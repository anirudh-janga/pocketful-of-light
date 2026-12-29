// Figures from the real world, in metres, each with where it comes from. Ours are measured
// against them. The ones for the sketches are in standards-old.mjs.
type Range = readonly [low: number, high: number];
export interface Standard { long?: Range; wide?: Range; high?: Range; source: string }
export const STANDARDS: Readonly<Record<string, Standard>> = {
  spruce: { high: [10, 40], source: 'Norway spruce, 35 to 55 m when old; valley trees are younger. https://en.wikipedia.org/wiki/Picea_abies' },
  maple: { high: [8, 35], source: 'Sycamore maple, 20 to 35 m; wide and lower in open pasture. https://en.wikipedia.org/wiki/Acer_pseudoplatanus' },
  larch: { high: [10, 45], source: 'European larch, 25 to 45 m. https://en.wikipedia.org/wiki/Larix_decidua' },
  birch: { high: [8, 25], source: 'Silver birch, 15 to 25 m. https://en.wikipedia.org/wiki/Betula_pendula' },
  cow: { high: [1.2, 1.6], long: [2, 2.7], source: 'Alpine dairy cattle, about 1.4 m at the withers. https://en.wikipedia.org/wiki/Simmental_cattle' },
  fox: { high: [0.35, 0.5], long: [0.8, 1.45], source: 'Red fox: 35 to 50 cm at the shoulder. https://en.wikipedia.org/wiki/Red_fox' },
  hare: { long: [0.45, 0.65], source: 'Mountain hare, 45 to 65 cm. https://en.wikipedia.org/wiki/Mountain_hare' },
  duck: { long: [0.5, 0.65], source: 'Mallard, 50 to 65 cm. https://en.wikipedia.org/wiki/Mallard' },
};
export const RAIL = {
  steepest: 0.025, tightest: 50,
  source: 'Metre-gauge lines worked by small tank engines keep near 2.5%; the Rhaetian Railway curves down to 45 to 70 m. https://en.wikipedia.org/wiki/Rhaetian_Railway',
};
/** The valley in deep winter, in degrees: the mean of a January day, and of its nights and afternoons. */
export const JANUARY = { mean: -4.7, usual: [-8.8, 0], source: 'Davos, 1,594 m. https://en.wikipedia.org/wiki/Davos' } as const;
/** How high the sun stands at noon at 46.6 degrees north: 90 - 46.6, and 23.4 more or less at midsummer and midwinter. */
export const NOON = { summer: [64, 68], winter: [19, 22] } as const;

/** Cock's-foot, along the head from the first branch to the tip, and along one spikelet, in metres. */
export const COCKSFOOT = {
  panicle: [0.15, 0.30],
  spikelet: [0.005, 0.009],
  source: 'NSW Flora Online, Dactylis glomerata. https://plantnet.rbgsyd.nsw.gov.au/cgi-bin/NSWfl.pl?lvl=sp&name=Dactylis~glomerata&page=nswfl',
} as const;
