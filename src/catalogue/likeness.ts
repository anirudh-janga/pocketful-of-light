// Which photographs each thing is held against, by their names in references/. What to look
// at, and whose they are, is read from the tables in references/README.md, and nowhere else.
/** A look of its own is written after a stroke: flowers/1 is the poppies. */
export const LIKENESS: Readonly<Record<string, readonly string[]>> = {
  engine: ['trains/wengernalp'], coach: ['trains/wengernalp'],
  'train-express': ['trains/princess-elizabeth'], 'car-express': ['trains/princess-elizabeth'],
  'train-sleeper': ['trains/wagons-lits'], 'car-sleeperCar': ['trains/wagons-lits', 'interiors/sleeper-outside', 'interiors/sleeper-livery'],
  'room-sleeper': ['interiors/sleeper-bed', 'interiors/sleeper-basin', 'interiors/sleeper-drawing'],
  'room-express': ['interiors/dining-car', 'interiors/parlor-car', 'interiors/observation-car'],
  'room-goods': ['interiors/caboose-1', 'interiors/caboose-2'],
  track: ['track/chairs-and-keys', 'track/rail-joint', 'track/sleepers-on-stone', 'track/stones-and-timber', 'track/track-through-woods'],
  bridge: ['track/stone-viaduct', 'track/viaduct-deck'], platform: ['buildings/station-2', 'buildings/station-1'],
  station: ['buildings/station-1', 'buildings/station-2'], farmhouse: ['buildings/chalet-1', 'buildings/chalet-2', 'buildings/chalet-3'],
  chapel: ['buildings/clock-1', 'buildings/clock-2', 'buildings/chapel-2', 'buildings/chapel-1'],
  sheep: ['wildlife/sheep-1', 'wildlife/sheep-2'], 'sheep/1': ['wildlife/sheep-3', 'wildlife/lamb-1'],
  lamb: ['wildlife/lamb-1', 'wildlife/sheep-1'], 'lamb/1': ['wildlife/lamb-1', 'wildlife/sheep-3'],
  barn: ['buildings/chalet-3', 'buildings/chalet-2'], stalled: ['wildlife/cow-3', 'wildlife/cow-2'],
  cow: ['wildlife/cow-3', 'wildlife/cow-2'], 'cow/1': ['wildlife/cow-1', 'wildlife/cow-3', 'wildlife/cow-2'],
  fox: ['wildlife/fox-1', 'wildlife/fox-3'], hare: ['wildlife/hare-1', 'wildlife/hare-2'],
  duck: ['wildlife/duck-1'], 'duck/1': ['wildlife/duck-2'],
  garden: ['gardens/fence-and-arch', 'gardens/kitchen-garden'], 'garden-planted': ['gardens/fence-and-arch', 'gardens/kitchen-garden'],
  'garden-bed': ['gardens/kitchen-garden'], 'garden-bed/2': ['gardens/runner-bean'], 'garden-bed/3': ['gardens/sunflower'],
  'animal-deer': ['wildlife/roe-6', 'wildlife/roe-2', 'wildlife/roe-4'], rabbit: ['wildlife/rabbit-6', 'wildlife/rabbit-5'],
  'animal-hedgehog': ['wildlife/hedgehog-4', 'wildlife/hedgehog-6'], 'animal-squirrel': ['wildlife/squirrel-4', 'wildlife/squirrel-3', 'wildlife/squirrel-1'],
  'animal-marmot': ['wildlife/marmot-5', 'wildlife/marmot-3'], 'animal-swan': ['wildlife/swan-2', 'wildlife/swan-3'],
  'animal-bird': ['wildlife/robin-5', 'wildlife/robin-4'], 'animal-eagle': ['wildlife/eagle-6', 'wildlife/eagle-1', 'wildlife/eagle-2'],
  maple: ['plants/maple-1', 'plants/maple-2', 'plants/maple-3'], birch: ['plants/birch-1', 'plants/birch-2', 'plants/birch-3'],
  larch: ['plants/larch-1', 'plants/larch-2', 'plants/larch-3'], spruce: ['plants/spruce-1', 'plants/spruce-2', 'plants/spruce-3'],
  flowers: ['plants/daisy-1', 'plants/daisy-2'], 'flowers/1': ['plants/poppy-1', 'plants/poppy-2'],
  'flowers/2': ['plants/bellflower-1', 'plants/bellflower-2'], 'flowers/3': ['plants/buttercup-2', 'plants/buttercup-1'],
  'flowers/4': ['plants/campion-1', 'plants/campion-2'],
  'flower-daisy': ['plants/daisy-1', 'plants/daisy-2'], 'flower-poppy': ['plants/poppy-1', 'plants/poppy-2'],
  'flower-buttercup': ['plants/buttercup-2', 'plants/buttercup-1'],
  'flower-foxglove': ['plants/foxglove'], 'flower-lupin': ['plants/lupin'], 'flower-cornflower': ['plants/cornflower'],
  'flower-cowslip': ['plants/cowslip'], 'flower-clover': ['plants/clover'], 'flower-gentian': ['plants/gentian'],
  'flower-edelweiss': ['plants/edelweiss'], 'flower-crocus': ['plants/crocus'], 'flower-forget-me-not': ['plants/forget-me-not'],
  'odd-mirror': ['water/lake-mirror', 'water/lake-evening', 'water/lake-from-above'],
  'odd-foam': ['water/shore-stones', 'water/lake-evening'],
  grass: ['plants/grass-1', 'plants/grass-2', 'plants/grass-3', 'plants/grass-4', 'plants/grass-5'],
  meadow: ['plants/meadow-1', 'plants/meadow-2', 'plants/meadow-3', 'plants/meadow-4', 'plants/meadow-5'],
  'land-lawn': ['plants/lawn-1', 'plants/lawn-2', 'plants/meadow-5'], 'odd-pegs': ['plants/lawn-1', 'plants/lawn-2'],
  'land-lane': ['plants/lane-1', 'plants/lane-2', 'plants/valley-8', 'plants/valley-7'],
  'land-meadow': ['plants/valley-1', 'plants/valley-2', 'plants/valley-3', 'plants/valley-4', 'plants/valley-5', 'plants/valley-6',
    'plants/valley-7', 'plants/valley-8', 'plants/valley-9', 'plants/grass-1', 'plants/grass-2', 'plants/grass-3', 'plants/grass-4', 'plants/grass-5'],
};
export const likenessOf = (id: string, look = 0): readonly string[] => LIKENESS[`${id}/${look}`] ?? LIKENESS[id] ?? [];

export interface Credit { what: string; by: string; licence: string; page: string }
/** Reads the tables of references/README.md: a credit for each picture, by its name. */
export function credits(readme: string): ReadonlyMap<string, Credit> {
  const row = /^\| \[[^\]]+\]\(([\w/-]+)\.jpg\) \| (.+?) \| (.+?) \| (.+?) \| \[page\]\((\S+)\) \|$/gm;
  return new Map([...readme.matchAll(row)].map(([, name, what, by, licence, page]) => [name, { what: what.replaceAll('*', ''), by, licence, page }]));
}
