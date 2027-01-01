// Everything the catalogue shows, in order. A new asset is one entry here; the page, its address, the search and the
// checks follow by themselves. Its model is named as the camera names it in the art store.

/** How a thing is made, and so how it is read and drawn. */
export type Made =
  | { as: 'house'; model: string }
  | { as: 'tree'; model: string }
  | { as: 'plant'; model: string }
  | { as: 'animal' }
  | { as: 'train'; cars: readonly string[] }
  | { as: 'wheel'; model: string }
  | { as: 'person'; id: string };

/** A way the thing can stand: another pose, or wheels that turn. */
export interface Look { name: string; model?: string; rolling?: true; pose?: 'idle' | 'talk' | 'sit' | 'sig' }

export interface Item {
  id: string;
  name: string;
  group: Group;
  /** What it is, in one sentence. */
  about: string;
  made: Made;
  looks?: readonly Look[];
  /** From which side it is first seen, in degrees round it. */
  from?: number;
  /** Why it is not up to our standard yet. Whatever has none is finished. */
  left?: string;
}

export const GROUPS = ['Neighbors', 'Houses', 'The train', 'Animals', 'Trees and plants'] as const;
export type Group = (typeof GROUPS)[number];

const POSES: readonly Look[] = [
  { name: 'Standing', pose: 'idle' }, { name: 'Waving', pose: 'talk' }, { name: 'Sitting', pose: 'sit' }, { name: 'For the camera', pose: 'sig' },
];
const ROLL: readonly Look[] = [{ name: 'Standing still' }, { name: 'Rolling', rolling: true }];
const OLDER = 'Older than the new trees: its leaves are still to be drawn one by one.';

const neighbor = (id: string, name: string, about: string): Item => (
  { id, name, group: 'Neighbors', about, made: { as: 'person', id }, looks: POSES });
const car = (id: string, name: string, about: string, model: string): Item => (
  { id, name, group: 'The train', about, made: { as: 'train', cars: [model] }, looks: ROLL });
const plant = (id: string, name: string, about: string, model: string): Item => (
  { id, name, group: 'Trees and plants', about, made: { as: 'plant', model }, left: OLDER });

export const ITEMS: readonly Item[] = [
  neighbor('marta', 'Marta', 'The baker. She came for one night, thirty-one winters ago.'),
  neighbor('juna', 'Juna', 'Nine years old, maker of maps, and friend of every hen.'),
  neighbor('anselm', 'Anselm', 'The station keeper, who meets every train and paints them afterwards.'),
  neighbor('teodor', 'Teodor', 'The miller, who also keeps the bees.'),
  neighbor('pia', 'Pia', 'The boat builder, down by the lake.'),

  { id: 'bakery', name: 'Bakery', group: 'Houses', about: 'Marta’s shop, with loaves in the window.', made: { as: 'house', model: 'bakery' } },
  { id: 'chalet', name: 'Log chalet', group: 'Houses', about: 'Notched logs on a stone foot, and a balcony under a deep roof.', made: { as: 'house', model: 'chalet' } },

  { id: 'train', name: 'The whole train', group: 'The train', about: 'The engine and its three carriages, coupled.',
    made: { as: 'train', cars: ['loco', 'coach', 'dining', 'saloon'] }, looks: ROLL, from: -42 },
  car('engine', 'Engine', 'Six driving wheels, joined by rods that go round with them.', 'loco'),
  car('coach', 'Coach', 'Seats by the window, for short rides and long ones.', 'coach'),
  car('dining-car', 'Dining car', 'Tables laid for lunch, with a lamp on each.', 'dining'),
  car('saloon', 'Saloon', 'The last carriage, with a platform at its end.', 'saloon'),
  { id: 'driving-wheel', name: 'Driving wheel', group: 'The train', about: 'One of the engine’s six: spokes, a steel tire, and a weight against the rod.',
    made: { as: 'wheel', model: 'driver' } },

  { id: 'cow', name: 'Cow', group: 'Animals', about: 'One of the two on the pasture.', made: { as: 'animal' },
    looks: [{ name: 'Looking at you', model: 'cow0' }, { name: 'Standing', model: 'cow1' }, { name: 'Happy', model: 'cow2' }] },
  { id: 'sheep', name: 'Sheep', group: 'Animals', about: 'She lives in the pen by the lake path.', made: { as: 'animal' },
    looks: [{ name: 'Looking', model: 'sheep0' }, { name: 'Grazing', model: 'sheep1' }] },
  { id: 'white-hen', name: 'White hen', group: 'Animals', about: 'One of the flock that Juna feeds.', made: { as: 'animal' },
    looks: [{ name: 'Looking', model: 'hen00' }, { name: 'Pecking', model: 'hen01' }] },
  { id: 'brown-hen', name: 'Brown hen', group: 'Animals', about: 'Another of the flock, each feather drawn.', made: { as: 'animal' },
    looks: [{ name: 'Looking', model: 'hen10' }, { name: 'Pecking', model: 'hen11' }] },
  { id: 'duck', name: 'Duck', group: 'Animals', about: 'She swims on the lake with three ducklings behind her.', made: { as: 'animal' }, looks: [{ name: 'Swimming', model: 'duck' }] },

  { id: 'oak', name: 'Oak', group: 'Trees and plants', about: 'Grown branch by branch, each leaf with its lobes and veins.', made: { as: 'tree', model: 'oak' } },
  { id: 'birch', name: 'Birch', group: 'Trees and plants', about: 'White bark that peels in bands, and small toothed leaves.', made: { as: 'tree', model: 'birch' } },
  { id: 'spruce', name: 'Old spruce', group: 'Trees and plants', about: 'Its boughs sink with age and lift again at the tips.', made: { as: 'tree', model: 'pA' } },
  { id: 'young-spruce', name: 'Young spruce', group: 'Trees and plants', about: 'Narrower, with this year’s light green tips.', made: { as: 'tree', model: 'pB' } },
  plant('willow', 'Willow', 'It hangs over the water by the boathouse.', 'willow0'),
  plant('bush', 'Bush', 'It fills the gaps between houses and paths.', 'bush0'),
  plant('reeds', 'Reeds', 'They stand along the shore.', 'reed0'),
];

/** The entry an address names, or the first. */
export const itemOf = (id: string): Item => ITEMS.find((i) => i.id === id) ?? ITEMS[0];

/** What a search finds: every word must be somewhere in the name, the group or the sentence. */
export function find(words: string): readonly Item[] {
  const all = words.toLowerCase().split(/\s+/).filter(Boolean);
  return ITEMS.filter((i) => { const text = `${i.name} ${i.group} ${i.about}`.toLowerCase(); return all.every((w) => text.includes(w)); });
}
