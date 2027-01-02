import { FLOWERS } from './flowers.ts';
import type { Chapter, Flower } from './flowers.ts';
import { chance } from './geo.ts';
// Mixtures: a handful of flowers that grow together, each in one color, so that one line over the lawn is a whole border.

/** One flower of a mixture, in one of its colors. */
export interface Part {
  flower: Flower;
  color: number;
}
const MOST = 6;
const NAMES: Record<string, string> = {
  europe: 'Meadow and woodland',
  mediterranean: 'Sunny slope',
  'east-asia': 'Japanese garden',
  'south-asia': 'Himalaya and tropics',
  africa: 'Cape hillside',
  'north-america': 'Prairie',
  mexico: 'Tropical bright',
  'south-america': 'Andes and Amazon',
  oceania: 'Bush garden',
  spring: 'A spring border',
  summer: 'A summer border',
  autumn: 'An autumn border',
  water: 'Pond and bank',
};

const SOUTH =
  /^(Australia|Antarctica|Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea)|America\/(Sao_Paulo|Argentina|Santiago|Montevideo|Asuncion|La_Paz|Lima)|Africa\/(Johannesburg|Maputo|Harare|Windhoek|Gaborone|Maseru|Mbabane|Lusaka|Blantyre)|Indian\/(Mauritius|Reunion|Antananarivo))/;
/** The season outside your window. There is no winter here: autumn lingers, and spring comes early. */
export function seasonNow(now = new Date(), zone = Intl.DateTimeFormat().resolvedOptions().timeZone): string {
  const month = (now.getMonth() + (SOUTH.test(zone ?? '') ? 6 : 0)) % 12;
  return month >= 1 && month <= 4 ? 'spring' : month >= 5 && month <= 7 ? 'summer' : 'autumn';
}

/** Puts a mixture together from a chapter of the book: what blooms now first, and never two alike. */
export function partsOf(c: Chapter, season: string, seed: number): Part[] {
  const r = chance(seed);
  const shuffled = <T>(all: readonly T[]): T[] =>
    all
      .map((x) => [r(), x] as const)
      .sort((a, b) => a[0] - b[0])
      .map(([, x]) => x);
  const pool = FLOWERS.filter((f) => c.has(f) && (c.id === 'water' ? f.home !== 'land' : f.home === 'land'));
  const now = pool.filter((f) => c.id in SEASONS || f.seasons.includes(season));
  const rest = pool.filter((f) => !now.includes(f));
  const parts = [...shuffled(now), ...shuffled(rest)].slice(0, Math.max(4, Math.min(MOST, now.length)));
  if (c.id === 'water' && !parts.some((f) => f.home === 'water')) parts[0] = pool.find((f) => f.home === 'water')!;
  return parts.map((flower) => {
    const fits = flower.colors.map((_, k) => k).filter((k) => !c.paints || c.paints(flower.colors[k]));
    return { flower, color: fits[Math.floor(r() * fits.length)] };
  });
}
const SEASONS = { spring: 1, summer: 1, autumn: 1 };

/** A mixture as the book and the tray know it. */
export function mixture(c: Chapter, season = seasonNow(), seed = Math.floor(Math.random() * 1e9)): Flower {
  const mix = partsOf(c, season, seed);
  const apart = mix.reduce((n, p) => n + p.flower.apart, 0) / mix.length;
  return {
    id: `mix-${c.id}`,
    name: NAMES[c.id] ?? `All ${c.name.toLowerCase()}`,
    latin: '',
    native: '',
    region: '',
    seasons: [],
    home: c.id === 'water' ? 'water' : 'land',
    height: [],
    apart,
    colors: mix.map((p) => p.flower.colors[p.color]),
    sheet: [],
    mix,
    again: () => mixture(c, season),
  };
}
