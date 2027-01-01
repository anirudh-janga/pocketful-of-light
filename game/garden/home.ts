import { chance, clamp, mix } from './geo.ts';
import type { Spot } from './geo.ts';
import type { Kind, Place, Thing } from './place.ts';
// The traveler's own garden behind the house: a lawn to fill with flowers, a gravel path, and a pond with a landing.
const W = 27;
const FRONT = -18;
const BACK = 20;
const HOUSE: Spot = [-3, 14];

const KINDS: Record<string, Kind> = {
  home: { box: [-2.15, -1.75, 2.5, 1.8], lamp: [0.63, -1.95, 1.9, 4.2, 1.1], tall: true },
  oak: { round: 0.4, tall: true },
  birch: { round: 0.28, tall: true },
  appletree: { round: 0.3, tall: true },
  fir: { round: 0.5, tall: true },
  youngfir: { round: 0.4, tall: true },
  fence_x: { mid: [1, 0] },
  fence_y: { mid: [0, 1] },
  arch: {},
  bench: { box: [-0.6, -0.2, 0.6, 0.22] },
  pots: { round: 0.3 },
  hive: { round: 0.35 },
  well: { round: 0.62 },
  lamp: { round: 0.14, lamp: [0, -0.27, 0.9, 3.2, 1] },
  jetty: { deck: [-0.5, -1.2, 0.5, 1.08], flat: true },
  stone_a: { round: 0.34 },
  stone_b: { round: 0.26 },
  stone_c: { round: 0.2 },
  step: { flat: true },
  tuft_a: { bends: true },
  tuft_b: { bends: true },
  tuft_c: { bends: true },
  tuft_d: { bends: true },
};

/** A white fence all round, in lengths of two. */
function fences(): Thing[] {
  const all: Thing[] = [];
  for (let x = -W; x < W; x += 2) for (const y of [FRONT, BACK]) all.push({ is: 'fence_x', at: [x, y] });
  for (let y = FRONT; y < BACK; y += 2) for (const x of [-W, W]) all.push({ is: 'fence_y', at: [x, y] });
  return all;
}

/** The wood beyond the fence, thick enough that the garden's end is never the world's. */
function wood(): Thing[] {
  const r = chance(7);
  const all: Thing[] = [];
  const far = (x: number, y: number): number => Math.max(Math.abs(x) - W, y - BACK, FRONT - y);
  for (let x = -W - 14; x < W + 14; x += 2.7) {
    for (let y = FRONT - 13; y < BACK + 13; y += 2.9) {
      const at: Spot = [x + (r() - 0.5) * 2, y + (r() - 0.5) * 2];
      const d = far(...at);
      if (d < 1.9 || r() < 0.14) continue;
      const pick = r();
      const is = pick < 0.36 ? 'fir' : pick < 0.58 ? 'youngfir' : pick < 0.8 ? 'oak' : 'birch';
      all.push({ is, at, other: r() < 0.5, size: 0.86 + r() * 0.3 });
    }
  }
  return all;
}

/** Grass the mower does not reach: along the fence, at the feet of trees and stones. */
function longGrass(feet: readonly Thing[]): Thing[] {
  const r = chance(19);
  const all: Thing[] = [];
  const tuft = (x: number, y: number): void => {
    all.push({ is: ['tuft_a', 'tuft_b', 'tuft_c', 'tuft_d'][Math.floor(r() * 4)], at: [x, y], other: r() < 0.5, size: 0.75 + r() * 0.5 });
  };
  for (let x = -W; x < W; x += 0.34) for (const y of [FRONT, BACK]) tuft(x + r() * 0.3, y + (r() - 0.45) * 0.5);
  for (let y = FRONT; y < BACK; y += 0.34) for (const x of [-W, W]) tuft(x + (r() - 0.45) * 0.5, y + r() * 0.3);
  // and a few here and there in the lawn
  for (let i = 0; i < 150; i++) {
    const at: Spot = [(r() * 2 - 1) * (W - 1), mix(FRONT + 1, BACK - 1, r())];
    if (
      WATER.every((w) => Math.hypot(at[0] - w.at[0], at[1] - w.at[1]) > w.r + 0.8) &&
      Math.hypot(at[0] - HOUSE[0], at[1] - HOUSE[1]) > 3.4
    ) {
      all.push({ is: 'tuft_b', at, other: r() < 0.5, size: 0.4 + r() * 0.35 });
    }
  }
  for (const t of feet) {
    const wide = KINDS[t.is].round ?? 0.3;
    for (let i = 0; i < 5; i++) {
      const a = r() * 6.283;
      const d = wide * (0.5 + r() * 0.6);
      tuft(t.at[0] + Math.cos(a) * d, t.at[1] + Math.sin(a) * d);
    }
  }
  return all;
}

const WATER: Place['water'] = [
  { at: [9.5, 1], r: 4.1 },
  { at: [14.2, 2.6], r: 3.5 },
  { at: [6.2, -1.8], r: 2.5 },
  { at: [12.2, -2.2], r: 2.6 },
  { at: [17, 4.6], r: 2 },
];

/** Stones lie round the water in groups, with gaps to walk up to it. */
function shore(): Thing[] {
  const r = chance(31);
  const all: Thing[] = [];
  const inside = (x: number, y: number): boolean => WATER.some((w) => Math.hypot(x - w.at[0], y - w.at[1]) < w.r + 0.02);
  for (const w of WATER) {
    for (let a = 0; a < 6.283; a += (0.36 / w.r) * 1.7) {
      const d = w.r + 0.16 + r() * 0.18;
      const at: Spot = [w.at[0] + Math.cos(a) * d, w.at[1] + Math.sin(a) * d];
      if (inside(...at) || Math.sin(a * 3 + w.r) + r() * 0.9 < 0.35 || Math.hypot(at[0] - 5.2, at[1] - 2.2) < 1.3) continue;
      const pick = r();
      all.push({ is: pick < 0.3 ? 'stone_a' : pick < 0.62 ? 'stone_b' : 'stone_c', at, other: r() < 0.5, size: 0.7 + r() * 0.45 });
    }
  }
  return all;
}

const TREES: Thing[] = [
  { is: 'oak', at: [-16, 9], size: 1.1 },
  { is: 'birch', at: [-21, -4] },
  { is: 'birch', at: [-22.6, -2.4], other: true, size: 0.9 },
  { is: 'appletree', at: [-12, -11] },
  { is: 'appletree', at: [-7.6, -13], other: true, size: 0.92 },
  { is: 'appletree', at: [-16.4, -13.4], size: 0.95 },
  { is: 'oak', at: [21.5, 13], other: true },
  { is: 'birch', at: [19.6, -3.4], size: 1.05 },
  { is: 'fir', at: [-24, 15] },
  { is: 'youngfir', at: [-21.6, 16.6] },
];
const SHORE = shore();
const FURNITURE: Thing[] = [
  { is: 'home', at: HOUSE },
  { is: 'arch', at: [-3, 6.2] },
  { is: 'pots', at: [-4.5, 11.5] },
  { is: 'pots', at: [-1.35, 11.4], other: true, size: 0.9 },
  { is: 'bench', at: [-9.3, 11.6] },
  { is: 'bench', at: [5.2, 7.2] },
  { is: 'lamp', at: [-1.9, 9.4] },
  { is: 'lamp', at: [-4.2, 2.6] },
  { is: 'lamp', at: [4, 3.6] },
  { is: 'lamp', at: [-2.4, -7] },
  { is: 'well', at: [5.4, 12.6] },
  { is: 'hive', at: [-10, -8.6] },
  { is: 'hive', at: [-10.9, -8.9], other: true },
  { is: 'jetty', at: [6.3, 2.5] },
  ...(
    [
      [3.1, 6.3],
      [3.6, 5.6],
      [4.3, 5.1],
      [5.1, 4.7],
      [5.8, 4.25],
    ] as Spot[]
  ).map((at, k): Thing => ({ is: 'step', at, other: k % 2 > 0, size: 0.9 + (k % 3) * 0.08 })),
];

const PATHS: Place['paths'] = [
  {
    along: [
      [-3, 12.2],
      [-3.05, 9.6],
      [-3, 6.2],
      [-2.8, 3.4],
      [-3.4, 0.4],
      [-3.2, -3],
      [-1.6, -6.2],
      [1.6, -8.6],
      [6, -9.6],
      [11, -9],
    ],
    wide: 0.44,
  },
  {
    along: [
      [-2.9, 4.4],
      [-0.6, 5.2],
      [1.8, 6.2],
      [5.2, 6.5],
    ],
    wide: 0.3,
  },
  {
    along: [
      [-3.05, 9.9],
      [-5.6, 10.4],
      [-9.3, 10.9],
    ],
    wide: 0.28,
  },
  {
    along: [
      [-3.05, 9.7],
      [0, 10.6],
      [3.2, 11.4],
      [5.2, 11.6],
    ],
    wide: 0.28,
  },
  {
    along: [
      [-3.3, -2],
      [-7, -3],
      [-11, -2.4],
      [-14.6, 0.6],
      [-15.6, 4.6],
      [-13.4, 8.4],
      [-9.6, 10.7],
    ],
    wide: 0.3,
  },
];

/** Small flowers that came up in the lawn by themselves, in loose drifts clear of the paths and the water, so that there is something to find wherever you walk. */
function lawnFlowers(): Place['wild'] {
  const r = chance(41);
  const all: Place['wild'] = [];
  const kinds = [
    ['daisy'],
    ['cowslip', 'daisy'],
    ['harebell', 'daisy'],
    ['crocus'],
    ['poppy', 'cornflower'],
    ['windflower', 'sweet-violet'],
  ];
  const walked = ([x, y]: Spot): number =>
    Math.min(
      ...PATHS.flatMap(({ along }) =>
        along.slice(1).map(([bx, by], k) => {
          const [ax, ay] = along[k];
          const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
          return Math.hypot(x - mix(ax, bx, t), y - mix(ay, by, t));
        }),
      ),
    );
  for (let k = 0; k < 700 && all.length < 34; k++) {
    const at: Spot = [(r() * 2 - 1) * (W - 2), mix(FRONT + 2, BACK - 2, r())];
    const wide = 0.7 + r() * 0.9;
    const clear =
      walked(at) > wide + 0.45 &&
      WATER.every((w) => Math.hypot(at[0] - w.at[0], at[1] - w.at[1]) > w.r + wide + 0.9) &&
      Math.hypot(at[0] - HOUSE[0], at[1] - HOUSE[1]) > 3.6 + wide &&
      FURNITURE.every((t) => Math.hypot(at[0] - t.at[0], at[1] - t.at[1]) > wide + 0.5) &&
      all.every((o) => Math.hypot(at[0] - o.at[0], at[1] - o.at[1]) > 4);
    if (clear) all.push({ at, r: wide, with: kinds[all.length % kinds.length], thin: 0.16 });
  }
  return all;
}

export const HOME: Place = {
  from: [-W - 15, FRONT - 14],
  to: [W + 15, BACK + 14],
  inner: [-W + 0.35, FRONT + 0.35, W - 0.35, BACK - 0.35],
  paths: PATHS,
  beds: [
    { at: [-5.3, 11.9], r: 0.42, with: ['lavender'] },
    { at: [-5.9, 12], r: 0.4, with: ['lavender'] },
    { at: [-0.4, 11.9], r: 0.42, with: ['rose-floribunda'] },
    { at: [0.3, 12], r: 0.4, with: ['rose-floribunda', 'babys-breath'] },
    { at: [-4.6, 7.9], r: 0.72, with: ['foxglove', 'daisy'] },
    { at: [-4.9, 6.9], r: 0.66, with: ['daisy', 'poppy'] },
    { at: [-1.5, 8], r: 0.62, with: ['delphinium', 'salvia'] },
    { at: [-1.2, 7.1], r: 0.66, with: ['rudbeckia', 'salvia'] },
    { at: [-5.4, 1.4], r: 0.95, with: ['tulip'] },
    { at: [-6.4, 0.5], r: 0.95, with: ['tulip', 'forgetmenot'] },
    { at: [-5.7, -0.5], r: 0.8, with: ['daffodil', 'bluebell'] },
    { at: [-0.9, 1.6], r: 0.9 },
    { at: [-0.4, 0.4], r: 0.95 },
    { at: [-0.9, -0.9], r: 0.8 },
  ],
  water: WATER,
  wild: [
    { at: [11.6, 1.6], r: 1.15, with: ['waterlily'] },
    { at: [8.2, -1.6], r: 0.7, with: ['waterlily'] },
    { at: [15.4, 4.2], r: 0.8, with: ['lotus'] },
    { at: [13.1, -4.1], r: 0.5, with: ['waterflag'] },
    { at: [4.6, -2.9], r: 0.5, with: ['waterflag', 'pickerelweed'] },
    { at: [17.9, 5.4], r: 0.5, with: ['pickerelweed'] },
    { at: [-21, 8.4], r: 2.4, with: ['poppy', 'cornflower', 'daisy', 'grass'] },
    { at: [-23.2, 5.2], r: 1.8, with: ['daisy', 'cornflower', 'yarrow'] },
    { at: [-19, -14.4], r: 1.9, with: ['bluebell', 'primrose', 'fern'] },
    { at: [-22.6, -12.6], r: 1.7, with: ['bluebell', 'fern'] },
    { at: [20, -12.2], r: 2.3, with: ['rudbeckia', 'echinacea', 'grass'] },
    { at: [23.2, -9.6], r: 1.6, with: ['goldenrod', 'echinacea', 'grass'] },
    { at: [17.4, 15.6], r: 1.8, with: ['cosmos', 'scabious', 'grass'] },
    ...lawnFlowers(),
  ],
  kinds: KINDS,
  things: [...FURNITURE, ...TREES, ...SHORE, ...fences(), ...longGrass([...TREES, ...SHORE]), ...wood()],
  start: { at: [-3, 11.3], way: -Math.PI / 2 },
  door: { at: [-3, 11.6], near: 0.8 },
  rabbits: [
    [-10, 4],
    [-11.2, 3],
    [6.5, 8.5],
    [-16, -8],
    [16, -10],
  ],
};
