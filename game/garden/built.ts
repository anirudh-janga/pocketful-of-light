import type { FlowerSheet } from './art.ts';
import type { Plant } from './beds.ts';
import type { Flower } from './flowers.ts';
import type { Spot } from './geo.ts';
// What can be set up in the garden besides flowers. Each is kept like a flower: the way it is turned takes the place of its color.

export interface Built {
  id: string;
  name: string;
  /** Laid along a stroke, in lengths of this many units. Otherwise one is set down at a time. */
  long?: number;
  /** How many ways it can be turned, and over what angle: half a circle if it looks the same from behind. */
  ways: number;
  round: number;
  looks: number;
  /** What nobody walks through: circles, from its middle. */
  solid: readonly (readonly [x: number, y: number, r: number])[];
  /** Width, height and foot of its picture, in dots. */
  sheet: readonly [w: number, h: number, x: number, y: number];
  /** A lamp: how high above its foot, how far and how strong it shines. */
  lamp?: readonly [x: number, y: number, far: number, strong: number];
  /** A bridge: you walk on it, this far to both ends and to both sides, and it is this high in the middle. */
  deck?: readonly [along: number, across: number, high: number];
  /** The angle its first way is turned to, if not straight along the house. */
  from?: number;
  /** An edging, which can go between flowers. */
  low?: boolean;
  /** Stands in the water, or close to it. */
  wet?: boolean;
  /** A second picture that is drawn behind whoever stands in it. */
  behind?: string;
}
const HALF = Math.PI;
const WHOLE = Math.PI * 2;
const PPU = 180;
const one = (r: number): Built['solid'] => [[0, 0, r]];
const sheet = (w: number, h: number, foot: number): Built['sheet'] => [
  Math.round(w * PPU),
  Math.round(h * PPU),
  (w * PPU) / 2,
  Math.round((h - foot) * PPU),
];
/** The railing of the summer house, all round but for the side you come in. */
const RAILING = Array.from({ length: 29 }, (_, k) => {
  const a = (k + 2) * (WHOLE / 32);
  return [Math.sin(a) * 1.16, -Math.cos(a) * 1.16, 0.1] as const;
});

export const BUILT: readonly Built[] = [
  { id: 'picket', name: 'White fence', long: 0.6, ways: 16, round: HALF, looks: 2, solid: one(0.27), sheet: sheet(0.86, 1.12, 0.28) },
  { id: 'rustic', name: 'Rail fence', long: 0.6, ways: 16, round: HALF, looks: 2, solid: one(0.27), sheet: sheet(1.06, 1.16, 0.32) },
  { id: 'wall', name: 'Stone wall', long: 0.6, ways: 16, round: HALF, looks: 3, solid: one(0.3), sheet: sheet(0.9, 0.86, 0.28) },
  { id: 'hedge', name: 'Hedge', long: 0.4, ways: 1, round: WHOLE, looks: 3, solid: one(0.27), sheet: sheet(0.96, 1.06, 0.36) },
  { id: 'rock', name: 'Stones', long: 0.5, ways: 1, round: WHOLE, looks: 5, solid: one(0.22), sheet: sheet(1, 0.8, 0.3) },
  { id: 'bench', name: 'Bench', ways: 8, round: WHOLE, looks: 1, solid: one(0.42), sheet: sheet(1.5, 1.5, 0.46) },
  {
    id: 'lamp',
    name: 'Garden lamp',
    ways: 1,
    round: WHOLE,
    looks: 1,
    solid: one(0.12),
    sheet: sheet(0.9, 1.5, 0.28),
    lamp: [0, -0.27, 3.2, 1],
  },
  { id: 'arch', name: 'Rose arch', ways: 4, round: HALF, looks: 1, solid: [], sheet: sheet(2, 2.4, 0.54) },
  { id: 'birdhouse', name: 'Birdhouse', ways: 8, round: WHOLE, looks: 1, solid: one(0.1), sheet: sheet(0.7, 1.72, 0.24) },
  { id: 'pots', name: 'Pots of geraniums', ways: 1, round: WHOLE, looks: 1, solid: one(0.28), sheet: sheet(0.9, 0.9, 0.3) },
  { id: 'hive', name: 'Beehive', ways: 1, round: WHOLE, looks: 1, solid: one(0.33), sheet: sheet(0.9, 1.1, 0.32) },
  { id: 'chimes', name: 'Wind chimes', ways: 1, round: WHOLE, looks: 1, solid: one(0.08), sheet: sheet(0.8, 1.7, 0.26) },
  { id: 'flag', name: 'Flag', ways: 1, round: WHOLE, looks: 1, solid: one(0.1), sheet: sheet(1.3, 2.4, 0.28) },
  { id: 'gazebo', name: 'Summer house', ways: 1, round: WHOLE, looks: 1, solid: RAILING, sheet: sheet(3, 3.6, 1.1), behind: 'gazebo_back' },
  ...(
    [
      ['stone_edge', 'Stone edging', 3],
      ['brick_edge', 'Brick edging', 2],
      ['willow_edge', 'Woven willow edging', 2],
      ['picket_edge', 'Little pickets', 2],
    ] as const
  ).map(([id, name, looks]): Built => ({
    id,
    name,
    long: 0.6,
    ways: 16,
    round: HALF,
    looks,
    solid: [],
    low: true,
    sheet: sheet(0.86, 0.62, 0.26),
  })),
  { id: 'box_edge', name: 'Box edging', long: 0.24, ways: 1, round: WHOLE, looks: 3, solid: [], low: true, sheet: sheet(0.62, 0.58, 0.24) },
  ...(
    [
      ['climbing_rose', 'Climbing rose'],
      ['clematis', 'Clematis'],
      ['honeysuckle', 'Honeysuckle'],
      ['wisteria', 'Wisteria'],
      ['ivy', 'Ivy'],
    ] as const
  ).map(([id, name]): Built => ({ id, name, ways: 8, round: HALF, looks: 1, solid: one(0.3), sheet: sheet(1.24, 1.66, 0.34) })),
  { id: 'mushrooms', name: 'Toadstools', ways: 1, round: WHOLE, looks: 3, solid: [], sheet: sheet(0.56, 0.52, 0.2) },
  { id: 'clover', name: 'White clover', long: 0.34, ways: 1, round: WHOLE, looks: 3, solid: [], low: true, sheet: sheet(0.66, 0.5, 0.22) },
  { id: 'reeds', name: 'Reeds', long: 0.42, ways: 1, round: WHOLE, looks: 3, solid: [], wet: true, sheet: sheet(0.8, 1.52, 0.26) },
  {
    id: 'bridge',
    name: 'Little bridge',
    ways: 6,
    round: HALF,
    from: -Math.PI / 6,
    looks: 1,
    solid: [-0.57, 0.57].flatMap((y) => Array.from({ length: 13 }, (_, k) => [(k - 6) * 0.21, y, 0.05] as const)),
    sheet: sheet(3.4, 3.5, 1.3),
    behind: 'bridge_back',
    deck: [1.5, 0.5, 0.26],
  },
];
const byId = new Map(BUILT.map((b) => [b.id, b]));
export const builtOf = (id: string): Built | undefined => byId.get(id);

/** Which of its ways is nearest to an angle. */
export function wayOf(b: Built, angle: number): number {
  const k = Math.round(((angle - (b.from ?? 0)) / b.round) * b.ways) % b.ways;
  return (k + b.ways) % b.ways;
}

/** The angle it is turned to. */
export const angleOf = (b: Built, way: number): number => (b.from ?? 0) + (way / b.ways) * b.round;

/** How far it reaches from its middle. */
export const reach = (b: Built): number => Math.max(0.34, ...b.solid.map(([x, y, r]) => Math.hypot(x, y) + r));

/** The same words the flowers are described with, so that planting, undo and keeping need to know of only one kind. */
export const asFlower = (b: Built): Flower => ({
  id: b.id,
  name: b.name,
  latin: '',
  native: '',
  region: '',
  seasons: [],
  home: 'land',
  height: [],
  apart: b.long ?? reach(b),
  colors: [''],
  sheet: [],
  built: b,
});
export const BUILT_SHEETS: Record<string, FlowerSheet> = Object.fromEntries(
  BUILT.flatMap((b) => {
    const [w, h, x, y] = b.sheet;
    const s: FlowerSheet = { w, h, x, y, ppu: PPU, colors: b.ways, looks: b.looks, built: b.lamp ? 'lit' : 'plain' };
    return b.behind ? [[b.id, { ...s, behind: b.behind }] as const, [b.behind, s] as const] : [[b.id, s] as const];
  }),
);

/** The circles of everything that was set up, where nobody walks. */
export const solids = (all: readonly Plant[]): [number, number, number][] =>
  all.flatMap((p) => {
    const b = builtOf(p.id);
    if (!b) return [];
    // what is round stands the same however it is turned; only a bridge has sides
    const a = b.deck ? angleOf(b, p.color) : 0;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return b.solid.map(([x, y, r]): [number, number, number] => [p.x + x * c - y * s, p.y + x * s + y * c, r]);
  });

export interface Deck {
  x: number;
  y: number;
  /** The way it leads. */
  a: number;
  along: number;
  across: number;
  high: number;
}
/** Every bridge, where you can walk over water. */
export const decks = (all: readonly Plant[]): Deck[] =>
  all.flatMap((p) => {
    const b = builtOf(p.id);
    return b?.deck ? [{ x: p.x, y: p.y, a: angleOf(b, p.color), along: b.deck[0], across: b.deck[1], high: b.deck[2] }] : [];
  });
const onDeck = (d: Deck, x: number, y: number): Spot => [
  (x - d.x) * Math.cos(d.a) + (y - d.y) * Math.sin(d.a),
  (y - d.y) * Math.cos(d.a) - (x - d.x) * Math.sin(d.a),
];
export const isOn = (d: Deck, x: number, y: number): boolean => {
  const [l, w] = onDeck(d, x, y);
  return Math.abs(l) < d.along && Math.abs(w) < d.across;
};
/** How high the boards are under somebody's feet: a bridge is a shallow arch. */
export const riseAt = (d: Deck, x: number, y: number): number =>
  isOn(d, x, y) ? d.high * Math.cos((onDeck(d, x, y)[0] / d.along) * 1.45) : 0;
