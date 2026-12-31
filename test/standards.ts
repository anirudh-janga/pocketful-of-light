// Figures from the real world, in metres, each with where it comes from. Ours are measured
// against them. The ones for the sketches are in standards-old.mjs.
type Range = readonly [low: number, high: number];
export interface Standard { long?: Range; wide?: Range; high?: Range; source: string }
export const STANDARDS: Readonly<Record<string, Standard>> = {
  spruce: { high: [10, 40], source: 'Norway spruce, 35 to 55 m when old; valley trees are younger. https://en.wikipedia.org/wiki/Picea_abies' },
  maple: { high: [8, 35], source: 'Sycamore maple, 20 to 35 m; wide and lower in open pasture. https://en.wikipedia.org/wiki/Acer_pseudoplatanus' },
  larch: { high: [10, 45], source: 'European larch, 25 to 45 m. https://en.wikipedia.org/wiki/Larix_decidua' },
  birch: { high: [8, 25], source: 'Silver birch, 15 to 25 m. https://en.wikipedia.org/wiki/Betula_pendula' },
  clock: { high: [2.6, 4], source: 'Dials on platforms are 50 to 80 cm across, https://www.mobatime.com/product/metroline; the height is our choice: over your head, and in reach of your eye' },
  'weather-house': { high: [1.8, 2.4], source: 'The real ones are about 20 cm high and hang indoors, https://en.wikipedia.org/wiki/Weather_house; ours stands out of doors with its stage a little under your eyes, which is our choice' },
  'nest-box': { high: [0.25, 0.6], source: 'A box for tits is about 25 cm high; ours is twice that, so that the bird in it can be seen. https://en.wikipedia.org/wiki/Nest_box' },
  'map-board': { wide: [1, 2.6], high: [2, 3.2], source: 'Map boards in Swiss towns and at stations have a panel of 89.5 by 128 cm, the F4 poster, or wider, https://de.wikipedia.org/wiki/Plakat; the height of the roof is our choice' },
  halt: { long: [3, 6], high: [2.5, 4], source: 'Our reckoning: a bench for four, 60 cm a seat and room at the ends, and a doorway of 2.2 m under the roof' },
  garden: { long: [4, 12], wide: [4, 12], source: 'Our reckoning: four beds that can be reached across from both sides, 1.2 to 2 m, and paths for a barrow between them. '
    + 'Laid out as in https://www.babs.admin.ch/dam/de/sd-web/GTqMrX7aTsNY/gaerten3_merkblatt-de.pdf' },
  bench: { wide: [1.5, 2], high: [0.75, 1], source: 'Red benches stand all over the Swiss Alps, https://www.swisscommunity.org/en/news-media/swiss-revue/article/switzerland-and-its-bench-culture; the measures are our reckoning, from a seat at the height of a chair' },
  cow: { high: [1.2, 1.6], long: [2, 2.7], source: 'Alpine dairy cattle, about 1.4 m at the withers. https://en.wikipedia.org/wiki/Simmental_cattle' },
  fox: { high: [0.35, 0.5], long: [0.8, 1.45], source: 'Red fox: 35 to 50 cm at the shoulder. https://en.wikipedia.org/wiki/Red_fox' },
  hare: { long: [0.45, 0.65], source: 'Mountain hare, 45 to 65 cm. https://en.wikipedia.org/wiki/Mountain_hare' },
  sheep: { long: [1.1, 1.5], source: 'Valais Blacknose, ewes 72 to 78 cm at the withers; the length is our reckoning from that. https://en.wikipedia.org/wiki/Valais_Blacknose' },
  duck: { long: [0.5, 0.65], source: 'Mallard, 50 to 65 cm. https://en.wikipedia.org/wiki/Mallard' },
  rabbit: { long: [0.38, 0.5], source: 'European rabbit, 38 to 50 cm. https://animaldiversity.org/accounts/Oryctolagus_cuniculus/' },
};
/** Months in which each is heard, and the warmth, in degrees Celsius, below which it calls less. */
/** How long one rail is on a line laid with joints, and how often a steam engine with two cylinders puffs. */
export const JOINTS = { metres: [9.1, 18.3], source: 'Rails grew from 30 to 60 feet long. https://en.wikipedia.org/wiki/History_of_the_railway_track' } as const;
export const PUFFS = { inATurn: 4, source: 'Each of two cylinders is pushed from both ends, so four in one turn of the wheels. https://trains.com/?p=39527'
  + '; no two of them are quite as loud, https://cs.trains.com/trn/f/111/t/169345.aspx' } as const;
export const CALLS = {
  thrush: { months: [4, 8], source: 'Hermit thrush, sings from April to late August, mostly at dawn and dusk. '
    + 'https://www.massaudubon.org/our-work/birds-wildlife/bird-conservation-research/breeding-bird-atlases/find-a-bird-bba1?id=132; '
    + 'still near the top of a small tree, for a long time. https://www.nps.gov/parkhistory/online_books/grinnell/birds198.htm' },
  frogs: { months: [3, 8], cold: 5, source: 'Boreal chorus frog, from late March until late August in the mountains. '
    + 'https://mynpn.usanpn.org/npnapps/species/Pseudacris/maculata; calls less below 5 degrees. '
    + 'https://cranetrust.org/file_download/56f82fa5-2b52-47d9-9aae-bf9d1683159e' },
} as const;
/** How tall wild flowers stand, in metres. Ours may be up to twice the tallest, so that they show over our grass. */
export const FLOWERS: Readonly<Record<string, { tallest: number; on?: number; months: readonly [first: number, last: number]; source: string }>> = {
  'flower-foxglove': { tallest: 2, months: [6, 8], source: 'Digitalis purpurea, 1 to 2 m, summer. https://www.rhs.org.uk/plants/5862/digitalis-purpurea/details' },
  'flower-lupin': { tallest: 1.5, months: [5, 8], source: 'Lupinus polyphyllus, 1 to 1.5 m. https://www.rhs.org.uk/plants/10573/wd/details; '
    + 'in flower for six months from early spring in New Zealand. https://www.nzpcn.org.nz/flora/species/lupinus-polyphyllus/' },
  'flower-cornflower': { tallest: 0.8, months: [6, 8], source: 'Centaurea cyanus, to 80 cm, June to August. https://www.wildlifetrusts.org/node/326' },
  'flower-cowslip': { tallest: 0.5, months: [4, 5], source: 'Primula veris, 10 to 50 cm. https://www.rhs.org.uk/plants/13892/primula-veris/details; '
    + 'April to May. https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/plants/wild-flowers/cowslip/' },
  'flower-clover': { tallest: 0.4, months: [5, 10], source: 'Trifolium pratense, to 40 cm, May to October. https://www.wildlifetrusts.org/node/399' },
  'flower-gentian': { tallest: 0.1, on: 0.42, months: [4, 8], source: 'Gentiana acaulis, to 10 cm, spring and summer. https://www.rhs.org.uk/plants/7756/wd/details' },
  'flower-edelweiss': { tallest: 0.2, on: 0.42, months: [6, 8], source: 'Leontopodium nivale alpinum, 8 to 20 cm, on rocks and steep slopes at 2,200 m, '
    + 'in flower in mid-July. https://doc.rero.ch/record/332981/files/35_2014_Article_142.pdf' },
  'flower-crocus': { tallest: 0.15, on: 0.4, months: [3, 6], source: 'Crocus vernus, 10 to 15 cm. https://www.gardenia.net/plant/crocus_vernus; '
    + 'March to June. https://naturblick.museumfuernaturkunde.berlin/species/portrait/573?lang=en' },
  'flower-forget-me-not': { tallest: 0.5, months: [4, 6], source: 'Myosotis sylvatica, to 50 cm, April to June. https://wildlifetrusts.org/node/470' },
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
