import { BUILT } from '../garden/built.ts';
import type { Built } from '../garden/built.ts';
import { COLORS, FLOWERS, REGIONS } from '../garden/flowers.ts';
import type { Flower } from '../garden/flowers.ts';
// Everything the catalogue shows, in order. A new asset is one entry here; the page, its address, the search and the
// checks follow by themselves. Its model is named as the camera names it in the art store. Flowers come from the garden's own list.

/** How a thing is made, and so how it is read and drawn. */
export type Made =
  | { as: 'house'; model: string; wheel?: string }
  | { as: 'tree'; model: string }
  | { as: 'plant'; model: string }
  | { as: 'animal' }
  | { as: 'train'; cars: readonly string[] }
  | { as: 'wheel'; model: string }
  | { as: 'person'; id: string }
  | Drawn;
/** Painted from above for the garden, and not a model yet: shown as pictures. */
export type Drawn = { as: 'flower'; flower: Flower } | { as: 'thing'; thing: string; on: 'things' | 'room' } | { as: 'built'; built: Built } | Herd;
/** Animals seen from above, a coat each, which turn and move as they do in the garden. `beats`: wings or a tail that never rest. */
export interface Herd { as: 'herd'; kind: 'ducks' | 'rabbits' | 'fishes' | 'butterflies' | 'butterflies2' | 'bees' | 'bees2' | 'dragonflies' | 'hummingbirds' | 'songbirds'; coats: readonly string[]; beats?: true }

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
  /** Other names that a search should find it by. */
  also?: string;
  /** Why it is not up to our standard yet. Whatever has none is finished. */
  left?: string;
}

const MADE = ['Neighbors', 'Houses and yards', 'The train', 'Animals', 'Trees and plants', 'The garden', 'To set up in the garden', 'The room'] as const;
type Group = (typeof MADE)[number] | `Flowers from ${string}`;
const from = (region: string): Group => `Flowers from ${region.replace(/^Med/, 'the Med')}`;
export const GROUPS: readonly Group[] = [...MADE, ...REGIONS.map((r) => from(r.name))];
/** The groups to jump to from the top of the list. All flowers are one, and first, as they are the most and come last. */
export const JUMPS: readonly (readonly [string, Group])[] = [['Flowers', from(REGIONS[0].name)], ...MADE.map((g) => [g, g] as const)];

const POSES: readonly Look[] = [
  { name: 'Standing', pose: 'idle' }, { name: 'Waving', pose: 'talk' }, { name: 'Sitting', pose: 'sit' }, { name: 'For the camera', pose: 'sig' },
];
const ROLL: readonly Look[] = [{ name: 'Standing still' }, { name: 'Rolling', rolling: true }];
const TURN: readonly Look[] = [{ name: 'Turning', rolling: true }, { name: 'Standing still' }];
const OLDER = 'Older than the new trees: its leaves are still to be drawn one by one.';

const neighbor = (id: string, name: string, about: string): Item => (
  { id, name, group: 'Neighbors', about, made: { as: 'person', id }, looks: POSES });
const car = (id: string, name: string, about: string, model: string): Item => (
  { id, name, group: 'The train', about, made: { as: 'train', cars: [model] }, looks: ROLL });
const plant = (id: string, name: string, about: string, model: string): Item => (
  { id, name, group: 'Trees and plants', about, made: { as: 'plant', model }, left: OLDER });
const inGarden = (id: string, name: string, about: string, thing = id): Item => (
  { id: `garden-${id}`, name, group: 'The garden', about, made: { as: 'thing', thing, on: 'things' } });
const inRoom = (id: string, name: string, about: string, thing = id): Item => (
  { id, name, group: 'The room', about, made: { as: 'thing', thing, on: 'room' } });

const herd = (kind: Herd['kind'], name: string, about: string, coats: readonly string[], beats?: true): Item => (
  { id: `garden-${kind.replace('2', '-more')}`, name, group: 'The garden', about, also: coats.join(' '), made: { as: 'herd', kind, coats, beats } });
const SET: Record<string, string> = {
  picket: 'Draw a line on the lawn, and it stands along it.', rustic: 'Round rails between posts, for the far side of a meadow.',
  wall: 'Stones laid dry, with flat ones on top.', hedge: 'It grows along the line you draw.', rock: 'Each one different, with some moss.',
  bench: 'Turn it toward what you planted.', lamp: 'A lantern on a wooden post, lit when evening comes.', arch: 'White wood, with roses climbing one side.',
  stone_edge: 'Field stones round a bed, no higher than a hand.', brick_edge: 'Bricks leaning on one another along a path.', willow_edge: 'Rods woven between stakes, low enough to step over.',
  picket_edge: 'A fence for flowers, as high as your ankle.', box_edge: 'Clipped box, grown along the line you draw.',
  climbing_rose: 'Pink roses on a white trellis.', clematis: 'Large violet stars, each with a stripe down its petals.', honeysuckle: 'Cream and pink horns that smell best in the evening.',
  wisteria: 'Long lilac clusters that hang from a twisted stem.', ivy: 'Green all year, and the quickest to climb.', clover: 'Bees like it better than any lawn.', mushrooms: 'Red caps with white spots. To look at, never to eat.', reeds: 'Reed mace for the edge of the pond.',
  birdhouse: 'On a tall post, out of reach of cats.', pots: 'Three of them, in red, pink and white.', hive: 'Painted boards on four short legs.',
  chimes: 'They hang from an iron hook.', flag: 'Your own, with a flower on it.', gazebo: 'Eight sides and a wooden floor. You can walk in.',
};

const SEASON: Record<string, string> = { spring: 'spring', summer: 'summer', autumn: 'fall', winter: 'winter' };
const PLACE = { land: 'in a bed', edge: 'at the edge of the pond', water: 'on the pond' } as const;
const and = (all: readonly string[]): string => all.join(', ').replace(/, ([^,]*)$/, ' and $1');
const flower = (f: Flower): Item => ({
  id: f.id, name: f.name, group: from(REGIONS.find((r) => r.id === f.region)!.name), also: `${f.latin} ${f.native} ${f.seasons.join(' ')} ${COLORS.filter((c) => c.has(f)).map((c) => c.id).join(' ')}`,
  about: `Blooms in ${f.seasons.length > 3 ? 'every season' : and(f.seasons.map((s) => SEASON[s]))}, ${PLACE[f.home]}.`, made: { as: 'flower', flower: f },
});

export const ITEMS: readonly Item[] = [
  neighbor('marta', 'Marta', 'The baker. She came for one night, thirty-one winters ago.'),
  neighbor('juna', 'Juna', 'Nine years old, maker of maps, and friend of every hen.'),
  neighbor('anselm', 'Anselm', 'The station keeper, who meets every train and paints them afterwards.'),
  neighbor('teodor', 'Teodor', 'The miller, who also keeps the bees.'),
  neighbor('pia', 'Pia', 'The boat builder, down by the lake.'),

  { id: 'bakery', name: 'Bakery', group: 'Houses and yards', about: 'Marta’s shop, with loaves in the window.', made: { as: 'house', model: 'bakery' } },
  { id: 'chalet', name: 'Log chalet', group: 'Houses and yards', about: 'Notched logs on a stone foot, and a balcony under a deep roof.', made: { as: 'house', model: 'chalet' } },
  { id: 'second-chalet', name: 'Second chalet', group: 'Houses and yards', about: 'Honey-colored logs, cream shutters, and a blanket airing on the balcony.', made: { as: 'house', model: 'chalet2' } },
  { id: 'inn', name: 'Inn', group: 'Houses and yards', about: 'A golden bear on its sign, and geraniums on the balcony.', made: { as: 'house', model: 'inn' } },
  { id: 'station', name: 'Station', group: 'Houses and yards', about: 'Anselm’s clock, his bench, and a roof to wait under.', made: { as: 'house', model: 'station' } },
  { id: 'mill', name: 'Mill', group: 'Houses and yards', about: 'Teodor’s, with its wheel in the stream.', made: { as: 'house', model: 'mill', wheel: 'wheel' }, looks: TURN },
  { id: 'mill-wheel', name: 'Mill wheel', group: 'Houses and yards', about: 'The water fills its buckets, and their weight turns it.', made: { as: 'house', model: 'wheel', wheel: 'wheel' }, looks: TURN },
  { id: 'haystack', name: 'Haystack', group: 'Houses and yards', about: 'Hay from the summer, stacked outdoors for the winter.', made: { as: 'house', model: 'hay' } },
  { id: 'hay-heap', name: 'Heap of hay', group: 'Houses and yards', about: 'Not stacked yet. Someone left a straw hat on the fork.', made: { as: 'house', model: 'haycock' } },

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

  inGarden('home', 'The traveler’s house', 'Your own front door, with firewood stacked along the side.'),
  inGarden('well', 'Well', 'Round stones, a shingled roof and a bucket.'),
  inGarden('jetty', 'Jetty', 'Planks over the pond, down by the water lilies.'),
  inGarden('fence', 'Picket fence', 'It goes round the whole garden.', 'fence_x'),
  inGarden('apple-tree', 'Apple tree', 'A young one, with a round crown.', 'appletree'),
  inGarden('oak', 'Garden oak', 'It gives the garden its shade.', 'oak'),
  inGarden('birch', 'Garden birch', 'Thin twigs that hang down to the grass.', 'birch'),
  inGarden('fir', 'Garden fir', 'It stands behind the fence.', 'fir'),
  herd('ducks', 'Ducks', 'A family on the pond, with the ducklings behind their mother.', ['Drake', 'Duck', 'White duck', 'Duckling', 'White duckling']),
  herd('fishes', 'Pond fish', 'They come up under the lilies and turn away from your shadow.', ['Goldfish', 'Koi', 'Dark one', 'Yellow koi'], true),
  herd('rabbits', 'Rabbits', 'They sit on the lawn, and hop off when you come close.', ['Brown', 'White']),
  herd('butterflies', 'Butterflies', 'They go from flower to flower, wherever you planted some.', ['Orange', 'Blue', 'Cream', 'Rose'], true),
  herd('butterflies2', 'Wild butterflies', 'Nine kinds, each with its own marks.', ['Swallowtail', 'Blue morpho', 'Painted lady', 'Brimstone', 'Orange tip', 'Peacock', 'Red admiral', 'Small copper', 'Glasswing'], true),
  herd('dragonflies', 'Dragonflies', 'They hang over the edge of the pond and dart away.', ['Azure damselfly', 'Broad-bodied chaser', 'Common darter', 'Emperor'], true),
  herd('hummingbirds', 'Hummingbirds', 'They stand in the air before a flower and drink.', ['Ruby-throated', 'Violet-green', 'Rufous', 'Emerald'], true),
  herd('songbirds', 'Songbirds', 'They hop and peck on the lawn, and fly up when you come near.', ['Robin', 'Blue tit', 'Sparrow', 'Goldfinch', 'Blackbird']),
  herd('bees2', 'Wild bees', 'They work in your flowers beside the bees from the hive.', ['Bumblebee', 'Mason bee'], true),
  herd('bees', 'Honeybee', 'She lives in the hive and works in your flowers.', ['Honeybee'], true),

  ...BUILT.map((b): Item => ({
    id: `garden-${b.id.replace('_', '-')}`, name: b.name, group: 'To set up in the garden', about: SET[b.id] ?? 'Put it wherever you like in your garden.', made: { as: 'built', built: b },
  })),

  inRoom('room', 'Your room', 'A fire, a quilt, and empty frames for your own pictures.'),
  inRoom('armchair', 'Armchair', 'Soft and deep, with a yellow cushion.'),
  inRoom('tea-table', 'Tea table', 'Laid for tea, with an orange beside the pot.', 'table'),
  inRoom('chair', 'Chair', 'Turned legs, and a red seat to match the quilt.'),

  ...FLOWERS.map(flower).sort((a, b) => a.name.localeCompare(b.name)),
];
const DRAWN = new Set<Made['as']>(['flower', 'thing', 'built', 'herd']);
export const isDrawn = (made: Made): made is Drawn => DRAWN.has(made.as);
export const onWater = (made: Made): boolean => (made.as === 'flower' ? made.flower.home === 'water' : made.as === 'herd' && /ducks|fishes/.test(made.kind));

/** The entry an address names, or the first. */
export const itemOf = (id: string): Item => ITEMS.find((i) => i.id === id) ?? ITEMS[0];

const plain = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** What a search finds: every word must be somewhere in the name, the group or the sentence. */
export function find(words: string): readonly Item[] {
  const all = plain(words).split(/\s+/).filter(Boolean);
  return ITEMS.filter((i) => { const text = plain(`${i.name} ${i.group} ${i.about} ${i.also ?? ''}`); return all.every((w) => text.includes(w)); });
}
