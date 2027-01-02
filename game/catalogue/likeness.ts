// Which photographs of real things each entry is held against, by their names in references/. What to look at, and whose they
// are, is read from the tables in references/README.md. None of them is in the game: this page alone shows them.
const TRAIN = ['trains/princess-elizabeth', 'trains/wengernalp'], CARRIAGE = ['trains/wagons-lits', 'trains/wengernalp'];
const LIKENESS: Readonly<Record<string, readonly string[]>> = {
  bakery: ['buildings/chalet-1', 'buildings/chalet-2'], chalet: ['buildings/chalet-2', 'buildings/chalet-1', 'buildings/chalet-3'],
  'second-chalet': ['buildings/chalet-1', 'buildings/chalet-2', 'buildings/chalet-3'],
  train: TRAIN, engine: TRAIN, 'driving-wheel': ['trains/princess-elizabeth'], coach: CARRIAGE,
  'dining-car': ['interiors/dining-car', ...CARRIAGE], saloon: ['interiors/observation-car', 'interiors/parlor-car', ...CARRIAGE],
  cow: ['wildlife/cow-3', 'wildlife/cow-2', 'wildlife/cow-1'], sheep: ['wildlife/sheep-1', 'wildlife/sheep-2', 'wildlife/sheep-3'],
  'white-hen': ['wildlife/hen-1', 'wildlife/hen-3', 'wildlife/hen-2'], 'brown-hen': ['wildlife/hen-1', 'wildlife/hen-2'],
  duck: ['wildlife/duck-1', 'wildlife/duck-2'], oak: ['plants/oak-1', 'plants/oak-2'], birch: ['plants/birch-1', 'plants/birch-2', 'plants/birch-3'],
  spruce: ['plants/spruce-1', 'plants/spruce-2', 'plants/spruce-3'], 'young-spruce': ['plants/spruce-1', 'plants/spruce-2', 'plants/spruce-3'],
  reeds: ['plants/reed-1', 'plants/reed-2'],
  'garden-ducks': ['wildlife/duck-1', 'wildlife/duck-2'], 'garden-rabbits': ['wildlife/rabbit-6', 'wildlife/rabbit-5'],
  'garden-oak': ['plants/oak-1', 'plants/oak-2'], 'garden-birch': ['plants/birch-1', 'plants/birch-2', 'plants/birch-3'],
  'garden-arch': ['gardens/fence-and-arch'], 'garden-picket': ['gardens/fence-and-arch'], 'garden-fence': ['gardens/fence-and-arch'],
  daisy: ['plants/daisy-1', 'plants/daisy-2'], poppy: ['plants/poppy-1', 'plants/poppy-2'], sunflower: ['gardens/sunflower'],
  foxglove: ['plants/foxglove'], lupin: ['plants/lupin'], cornflower: ['plants/cornflower'], cowslip: ['plants/cowslip'],
  gentian: ['plants/gentian'], edelweiss: ['plants/edelweiss'], crocus: ['plants/crocus'], forgetmenot: ['plants/forget-me-not'],
};
export const held: readonly string[] = Object.keys(LIKENESS);
export const likenessOf = (id: string): readonly string[] => LIKENESS[id] ?? [];

export interface Credit { what: string; by: string; licence: string; page: string }
/** Reads the tables of references/README.md: a credit for each picture, by its name. */
export function credits(readme: string): ReadonlyMap<string, Credit> {
  const row = /^\| \[[^\]]+\]\(([\w/-]+)\.jpg\) \| (.+?) \| (.+?) \| (.+?) \| \[page\]\((\S+)\) \|$/gm;
  return new Map([...readme.matchAll(row)].map(([, name, what, by, licence, page]) => [name, { what: what.replaceAll('*', ''), by, licence, page }]));
}
