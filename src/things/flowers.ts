import { METRES } from '../core/thing.ts';
import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Dice } from '../lib/dice.ts';
import type { V3 } from '../lib/matrix.ts';
import { times } from '../lib/matrix.ts';
import { TAU, mix, smooth } from '../lib/numbers.ts';
import { about } from '../abilities/year.ts';
import { sow } from './drifts.ts';
import type { Drift, Spot } from './drifts.ts';
import { crocus, edelweiss, forgetMeNot, gentian } from './posies.ts';
import { DEEP, GOLDEN, GREEN, add, bell, close, pick, round, facing, leaf, onPetal, petal, plant, ring, sheet, skyIn, stem } from './petals.ts';
import type { Plant } from './petals.ts';
// Wild flowers brought over from Sunday Garden, each a thing of its own, so that each can be let in by
// itself. They are true to how the real ones grow, with plumper heads on stems tall enough to stand over
// our grass. Every plant bends from its root, in the wind and out of the way of your feet.

interface Kind extends Drift {
  id: string; name: string;
  /** metres, as we draw it */
  high: number;
  /** how many plants to a bunch, and how far they spread, in units */
  many: number; spread: number;
  /** the first and last season it flowers in */
  from: number; to: number;
  draw(p: Plant): void;
  /** in metres, how high a stone or a grassy hump it grows on, for plants lower than our grass */
  on?: { high: number; turf?: boolean };
}

const LEAVES = [DEEP, GREEN] as const;

// ---- foxglove: bells down one side of a tall stem, the lowest the largest and open first
const BELLS = [
  { out: ['#c0528f', '#d96ba6', '#e88bbb'], in: '#fbe9ef' }, { out: ['#a9549f', '#c475b8', '#d999cc'], in: '#f8e8f3' },
  { out: ['#e3cfae', '#f2e3c8', '#fbf3e2'], in: '#fffaf0' },
] as const;
const BELL = [[0.17, 0], [0.28, 0.4], [0.32, 0.82], [0.43, 1]] as const; // of its length
function foxglove(p: Plant): void {
  const { s, d, at, tall, k, lone } = p;
  const way = lone ? 0.5 : d.next() * TAU; // the side its bells hang on
  const up = stem(s, at, add(at, round(way, 0.02, tall)), round(way + 2, 0.006), 0.0062, GREEN, 4);
  const look = pick(BELLS, k);
  const [open, all] = [10, 16];
  for (let i = 0; i < all; i++) {
    const f = i / (all - 1);
    const [t, a, size] = [mix(0.36, 0.985, f ** 0.85), way + (((i * 2) % 5) - 2) * 0.46 + d.between(-0.15, 0.15), mix(1.12, 0.4, f)];
    const foot = up(t);
    if (i >= open) { // still shut: green-white buds that stand out from the stem
      const r = 0.013 * size;
      const b = add(foot, round(a, 0.012 * size, 0.002));
      s.ball(b, [r * 0.8, r * 1.25, r * 0.8], plant(i < open + 2 ? look.out[2] : '#c9d79a'), 4, 3);
      continue;
    }
    const m = facing(foot, [Math.sin(a), -0.7 - d.between(0, 0.35), Math.cos(a)], d.next());
    const l = 0.058 * size;
    s.frame(m, () => bell(s, { rings: BELL.map(([r, y]) => [r * l, y * l] as const), sides: 7, colors: look.out, inside: look.in }));
    close(p, m, () => { // a little green cap, and dark spots in the throat
      ring(s, 5, 0, { long: l * 0.34, wide: l * 0.24, open: 0.75, curl: 0.35, tip: 'point', colors: [DEEP], plain: true });
      for (let q = 0; q < 6; q++) s.ball(round(q * GOLDEN, l * (0.1 + 0.032 * q), l * 0.825), [l * 0.03, l * 0.01, l * 0.03], plant('#7d2b56'), 5, 2);
    });
  }
  for (let i = 0; i < 6; i++) {
    leaf(s, add(at, [0, 0.004, 0]), way + i * GOLDEN, d.between(0.45, 0.95), d.between(0.1, 0.14), 0.05, pick(LEAVES, i), { tip: 'small' });
  }
  for (let i = 0; i < 4; i++) {
    close(p, facing(up(0.12 + i * 0.07), [0, 1, 0]), () => leaf(s, [0, 0, 0], way + 1 + i * GOLDEN, 0.6, 0.075 - i * 0.012, 0.026, GREEN));
  }
}

// ---- lupin: rings of pea flowers, closing to a green point, over leaves like open hands
const SPIKES = [['#5a55b8', '#8d86dd', '#efe9fb'], ['#c75c95', '#e58bb6', '#fdeaf2'], ['#4668bf', '#7d9ce6', '#eef3ff']] as const;
function lupin({ s, d, at, tall, k }: Plant): void {
  const way = d.next() * TAU;
  const up = stem(s, at, add(at, round(way, 0.018, tall)), round(way + 2, 0.007), 0.006, GREEN, 4);
  const look = pick(SPIKES, k);
  const RINGS = 10;
  for (let i = 0; i < RINGS; i++) {
    const f = i / (RINGS - 1);
    const [many, size, foot] = [i > 6 ? 4 : 5, mix(0.034, 0.011, f ** 1.2), up(mix(0.4, 0.985, f ** 0.92))];
    for (let q = 0; q < many; q++) {
      const a = way + (q + (i % 2) * 0.5) * (TAU / many) + d.between(-0.12, 0.12);
      s.frame(facing(foot, [Math.sin(a), mix(0.3, 1.5, f), Math.cos(a)]), () => {
        const shut = i > 6;
        // the keel, as plump as a pea, and the banner that stands up behind it once it is open
        s.ball([0, size * 0.66, 0], [size * 0.3, size * 0.52, size * 0.36], plant(shut ? (i > 8 ? '#b9cf8d' : look[1]) : look[0]), 4, 2);
        if (shut) return;
        petal(s, Math.PI, { long: size * 1.12, wide: size, open: 0.15, curl: 1, tip: 'small', plain: true, colors: look, out: size * 0.12 });
      });
    }
  }
  for (let i = 0; i < 4; i++) hand(s, d, at, way + i * GOLDEN, tall * d.between(0.16, 0.36));
}
function hand(s: Shaper, d: Dice, at: V3, a: number, high: number): void {
  const top = add(at, round(a, d.between(0.055, 0.085), high));
  s.tube(at, top, 0.0028, 0.002, plant(GREEN), 3, false);
  s.frame(facing(top, [Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5]), () => {
    for (let q = 0; q < 7; q++) {
      const long = 0.055 * d.between(0.85, 1.1);
      petal(s, (q / 7) * TAU, { long, wide: 0.02, open: 1.15, curl: 1.6, tip: 'strap', plain: true, colors: [q % 2 ? '#7aa64e' : '#6b9743'] });
    }
  });
}

// ---- cornflower: flared, toothed trumpets round a violet tuft, on a scaly egg
const BLUES = [['#2f55c9', '#4b76ea', '#7298f5'], ['#3a4fc4', '#5a6ce6', '#8895f4'], ['#3b6fd2', '#5c93ee', '#8db6f8']] as const;
function cornflower(p: Plant): void {
  const { s, d, at, tall, k } = p;
  const way = d.next() * TAU;
  const head = add(at, round(way, 0.03, tall));
  const up = stem(s, at, head, round(way + 1.8, 0.008), 0.0034, '#7f9f68', 2);
  const look = pick(BLUES, k);
  const m = facing(head, round(way, d.between(0.15, 0.6), 1), d.next() * TAU);
  s.frame(m, () => {
    s.ball([0, 0.004, 0], [0.0105, 0.0155, 0.0105], plant('#7d8a55'), 6, 4);
    for (let i = 0; i < 8; i++) trumpet(s, (i / 8) * TAU + d.between(-0.1, 0.1), 0.05 * d.between(0.9, 1.1), d.between(0.85, 1.05), look);
    ring(s, 7, 0.3, { long: 0.026, wide: 0.008, open: 0.35, curl: 0.1, tip: 'point', plain: true, colors: ['#6a3fa8', '#8a5cc8'], out: 0.004 });
  });
  const scale = { long: 0.0095, wide: 0.0075, open: 0.3, curl: -0.1, tip: 'point', plain: true, colors: ['#93a063', '#66643f'] } as const;
  close(p, m, () => {
    for (let row = 0; row < 3; row++) { // scales, overlapping like tiles
      s.frame(facing([0, row * 0.006 - 0.009, 0], [0, 1, 0]), () =>
        ring(s, 7, row * 0.45, { ...scale, open: row ? 0.3 : 0.7, out: [0.005, 0.0082, 0.0092][row] }));
    }
    for (let q = 0; q < 8; q++) s.tube(round(q * GOLDEN, 0.005, 0.02), round(q * GOLDEN, 0.009, 0.037), 0.0008, 0.0011, plant('#43277a'), 3, false);
  });
  for (let i = 0; i < 4; i++) leaf(s, up(0.12 + i * 0.17), way + 1 + i * GOLDEN, 0.95, 0.085 - i * 0.012, 0.0095, '#86a873', { tip: 'strap', plain: true });
}
/** One outer floret: narrow at the foot, flared, and cut into three deep points. */
function trumpet(s: Shaper, turn: number, long: number, open: number, colors: readonly string[]): void {
  petal(s, turn, { long: long * 0.6, wide: long * 0.46, open, curl: open + 0.15, tip: 'small', plain: true, colors });
  const [r, y] = [Math.sin(open + 0.05) * long * 0.52, Math.cos(open + 0.05) * long * 0.52];
  for (const side of [-1, 0, 1]) {
    const point = { long: long * (side ? 0.43 : 0.5), wide: long * 0.19, open: open - 0.05, tip: 'point', plain: true, colors: colors.slice(1) } as const;
    s.frame(facing(round(turn + side * 0.25, r, y), [0, 1, 0]), () => petal(s, turn + side * 0.42, point));
  }
}

// ---- cowslip: a one-sided bunch of nodding yellow flowers in long pale sleeves, over a rosette
function cowslip(p: Plant): void {
  const { s, d, at, tall, lone } = p;
  const way = lone ? 0.5 : d.next() * TAU;
  const up = stem(s, at, add(at, round(way, 0.02, tall)), round(way + 2, 0.005), 0.0046, '#a4bb72');
  const top = up(1);
  for (let i = 0; i < 7; i++) {
    const a = way + (((i * 3) % 7) / 6 - 0.5) * 3.4;
    const high = i < 2;
    const hang = add(top, round(a, high ? 0.012 : d.between(0.018, 0.03), high ? 0.012 : d.between(-0.006, 0.01)));
    s.tube(top, hang, 0.0018, 0.0016, plant('#a4bb72'), 3, false);
    const down = high ? -0.1 : d.between(-1.5, -0.8);
    const m = facing(hang, [Math.sin(a), down, Math.cos(a)], d.next());
    const sky = skyIn(m);
    s.frame(m, () => bell(s, { rings: [[0.002, 0], [0.0086, 0.011], [0.0074, 0.03]], sides: 5, colors: ['#c3d296', '#dbe5b4'] }));
    const mouth = times(m, facing([0, 0.027, 0], [0, 1, 0]));
    const flower = { long: 0.0165, wide: 0.0155, open: 0.75, curl: 1, tip: 'small', plain: true, sky, soft: 0.7 } as const;
    s.frame(mouth, () => ring(s, 5, 0, { ...flower, colors: ['#f4b92c', '#fbd743'] }));
    close(p, mouth, () => ring(s, 5, 0, { ...flower, long: 0.0062, wide: 0.0046, open: 0.7, curl: 0.7, tip: 'round', colors: ['#e2701f'], out: 0.0012 }));
  }
  for (let i = 0; i < 6; i++) {
    leaf(s, add(at, [0, 0.003, 0]), way + i * GOLDEN, d.between(0.45, 0.95), d.between(0.08, 0.11), 0.034, i % 2 ? '#7ea650' : DEEP, { tip: 'small' });
  }
}

// ---- red clover: a ball of small florets over leaves of three, each with a pale mark
const BALLS = [['#c8558f', '#e283b1', '#f6c3d9'], ['#b9509b', '#d57fbd', '#f0c0e2'], ['#e3b3c6', '#f5dbe4', '#fff6f8']] as const;
function clover(p: Plant): void {
  const { s, d, at, tall, k } = p;
  const way = d.next() * TAU;
  const head = add(at, round(way, 0.022, tall));
  const up = stem(s, at, head, round(way + 2, 0.007), 0.0034, GREEN, 2);
  const look = pick(BALLS, k);
  const m = facing(head, round(way, 0.3, 1), way);
  const floret = (i: number, many: number, long: number): void => { // each as plump as a grain, pale at the top
    const y = 1 - ((i + 0.5) / many) * 1.8;
    const out = round(i * GOLDEN, Math.sqrt(1 - y * y), y);
    s.frame(facing([out[0] * 0.012, 0.014 + y * 0.012, out[2] * 0.012], add(out, [0, 0.3, 0]), i), () =>
      s.ball([0, long * 0.5, 0], [0.0047, long * 0.62, 0.0047], plant(look[y > 0.45 ? 2 : i % 3 ? 1 : 0]), 4, 2));
  };
  s.frame(m, () => {
    s.ball([0, 0.014, 0], [0.0165, 0.0165, 0.0165], plant(look[1]), 6, 4);
    for (let i = 0; i < 26; i++) floret(i, 26, 0.0165);
  });
  close(p, m, () => { for (let i = 0; i < 27; i++) floret(i + 0.5, 28, 0.0145); });
  trefoil(p, add(head, [0, -0.012, 0]), way + 1, 0.032, 1.0);
  for (let i = 0; i < 4; i++) {
    const a = way + 2 + i * GOLDEN;
    const from = i < 1 ? up(0.45) : at;
    const to = add(from, round(a, d.between(0.035, 0.06), i < 1 ? 0.04 : tall * d.between(0.3, 0.62)));
    s.tube(from, to, 0.002, 0.0016, plant(GREEN), 3, false);
    trefoil(p, to, a, d.between(0.036, 0.046), 1.15);
  }
}
function trefoil(p: Plant, at: V3, turn: number, long: number, open: number): void {
  const { s } = p;
  const m = facing(at, round(turn, 0.55, 1));
  const blade = { long, wide: long * 0.78, open, curl: open + 0.2, tip: 'small', cup: 0.3, colors: ['#6a9b48', '#76a850'] } as const;
  s.frame(m, () => ring(s, 3, turn, blade));
  close(p, m, () => { // the pale mark across each, a hair above the leaf
    for (let q = 0; q < 3; q++) {
      const spot = onPetal(turn + (q / 3) * TAU, blade);
      const over = (t: number, across: number): V3 => add(spot(t, 0.9, across), [0, long * 0.022, 0]);
      sheet(s, [[over(0.44, -0.72), over(0.6, 0), over(0.44, 0.72)], [over(0.54, -0.72), over(0.74, 0), over(0.54, 0.72)]], ['#c4d9a0']);
    }
  });
}

const open = ({ water, lane, rail, home, shade }: Spot, clear = 0.7): boolean =>
  Math.min(water, lane, rail, home) > clear && shade < 0.45;
const KINDS: readonly Kind[] = [
  { // the edge of the wood, and banks where the sun comes in
    id: 'flower-foxglove', name: 'Foxglove', high: 1.5, many: 3, spread: 0.2, from: 1, to: 1, draw: foxglove,
    drifts: 22, bunches: 14, reach: 1.9,
    likes: (p) => (open({ ...p, shade: 0 }, 1) && p.shade < 0.75
      ? Math.max(smooth(0.02, 0.2, p.shade), smooth(0.2, 0.4, p.slope) * 0.5) * smooth(30, 24, p.y) : 0),
  },
  { // gravel by streams and beside the railway, where it has run wild
    id: 'flower-lupin', name: 'Lupin', high: 1.2, many: 3, spread: 0.24, from: 0, to: 1, draw: lupin,
    drifts: 22, bunches: 16, reach: 2.1,
    likes: (p) => (open(p, 1) ? Math.max(smooth(7, 3, p.water), smooth(6.5, 3.5, p.rail)) * smooth(26, 20, p.y) : 0),
  },
  { // turned earth and the edges of lanes
    id: 'flower-cornflower', name: 'Cornflower', high: 0.95, many: 6, spread: 0.27, from: 1, to: 1, draw: cornflower,
    drifts: 16, bunches: 14, reach: 1.7,
    likes: (p) => (open(p) ? Math.max(smooth(7, 2.5, p.lane), smooth(7, 3, p.home)) * smooth(16, 10, p.y) : 0),
  },
  { // open meadow, the first of the year
    id: 'flower-cowslip', name: 'Cowslip', high: 0.8, many: 4, spread: 0.24, from: 0, to: 0, draw: cowslip,
    drifts: 30, bunches: 18, reach: 2.2,
    likes: (p) => (open(p) ? smooth(0.1, 0, p.shade) * smooth(1.5, 4, p.water) * smooth(24, 18, p.y) * 0.8 : 0),
  },
  { // grazed and trodden grass
    id: 'flower-clover', name: 'Red clover', high: 0.7, many: 6, spread: 0.25, from: 1, to: 2, draw: clover,
    drifts: 28, bunches: 14, reach: 1.9,
    likes: (p) => (open(p) ? (0.45 + 0.55 * smooth(8, 3, Math.min(p.lane, p.home))) * smooth(20, 14, p.y) : 0),
  },
  { // high pasture, on stones that lift it into the sun
    id: 'flower-gentian', name: 'Gentian', high: 0.2, on: { high: 0.42 }, many: 5, spread: 0.11, from: 0, to: 1, draw: gentian,
    drifts: 24, bunches: 7, reach: 1.7, clear: 3.5,
    likes: (p) => (open(p, 1) ? smooth(12, 18, p.y) * smooth(40, 34, p.y) : 0),
  },
  { // higher still, among the rocks
    id: 'flower-edelweiss', name: 'Edelweiss', high: 0.34, on: { high: 0.42 }, many: 5, spread: 0.11, from: 1, to: 1, draw: edelweiss,
    drifts: 24, bunches: 7, reach: 1.7, clear: 2.5,
    likes: (p) => (open(p, 1) ? smooth(16, 23, p.y) * smooth(42, 36, p.y) : 0),
  },
  { // humps in the pastures nearest the lanes and homes, as soon as the snow has gone
    id: 'flower-crocus', name: 'Crocus', high: 0.3, on: { high: 0.4, turf: true }, many: 7, spread: 0.14, from: 0, to: 0, draw: crocus,
    drifts: 26, bunches: 9, reach: 1.7, clear: 2.5,
    likes: (p) => (open(p, 0.9) ? smooth(12, 4, Math.min(p.home, p.lane)) * smooth(26, 20, p.y) * smooth(0.45, 0.3, p.slope) : 0),
  },
  { // damp ground beside streams
    id: 'flower-forget-me-not', name: 'Forget-me-not', high: 0.7, many: 4, spread: 0.17, from: 0, to: 1, draw: forgetMeNot,
    drifts: 24, bunches: 12, reach: 1.5,
    likes: (p) => (open({ ...p, shade: 0 }, 0.6) && p.shade < 0.7 ? smooth(4.5, 1.8, p.water) * smooth(26, 20, p.y) : 0),
  },
];

const BUNCH = 1;
/** A mossy stone whose top is where the plants stand, at nought, so that they bend from there and it does not. */
function rock(s: Shaper, high: number, wide: number, feet: readonly V3[]): void {
  const d = s.dice('stone');
  const color = d.pick(['#b2a99b', '#a59d93', '#bdb5a6']);
  s.ball([0, -high * 0.78, 0], [wide * 1.8, high * 0.78, wide * 1.6], { color, kind: 'rock' }, 12, 7, 0.16);
  s.ball([wide * 1.6, -high, wide * 0.8], [wide * 0.6, high * 0.42, wide * 0.55], { color, kind: 'rock' }, 9, 5, 0.18);
  const moss = plant(d.pick(['#6f8f42', '#7d9a4a']));
  for (let k = 0; k < 6; k++) { // cushions, each a little higher or lower than the next
    const [a, out, r] = [k * GOLDEN, k ? wide * 0.45 : 0, wide * d.between(0.42, 0.56)];
    s.ball(round(a, out, -0.019 - (k % 3) * 0.003), [r, 0.021, r], moss, 9, 4, 0.1);
  }
  for (const foot of feet) { // and one under each plant that stands where the stone has begun to fall away
    if (Math.hypot(foot[0], foot[2]) > wide * 0.6) s.ball(add(foot, [0, -0.019, 0]), [0.034, 0.021, 0.034], moss, 9, 4, 0.1);
  }
}
/** A low hump of short turf, as in the hump meadows of the Alps. */
function hump(s: Shaper, high: number, wide: number): void {
  const d = s.dice('hump');
  s.ball([0, -high * 0.7, 0], [wide * 1.7, high * 0.7, wide * 1.5], plant(d.pick(['#a6c654', '#9fc050'])), 14, 6, 0.1);
  for (let k = 0; k < 16; k++) { // blades on it, so that it is a piece of the meadow
    const [a, out] = [k * GOLDEN, wide * mix(0.5, 1.4, k / 15)];
    leaf(s, round(a, out, -high * 0.7 * (1 - Math.sqrt(1 - (out / (wide * 1.75)) ** 2)) - 0.004), a, d.between(0.9, 1.3), d.between(0.04, 0.07), 0.009,
      pick(['#a9cb52', '#8fb746'], k), { tip: 'strap', plain: true });
  }
}
const thingOf = (kind: Kind): Thing => ({
  id: kind.id, name: kind.name, group: 'Flowers', variants: 3, size: { high: kind.high + (kind.on?.high ?? 0) },
  looks: ['One', 'A bunch, in all its colours'],
  acts: [['', 'In the breeze'], ['walk', 'Somebody walks through']],
  about: (_look, year) => about(year, kind.from, kind.to),
  recipe(look, seed, level) {
    const s = new Shaper(seed, level);
    const many = look === BUNCH ? kind.many : 1;
    const room = s.dice('bunch');
    const { on } = kind;
    const feet = Array.from({ length: many }, (_, k): V3 => {
      // spread as seeds in a sunflower are, then nudged, so that none stand in one another
      const [a, r] = [k * GOLDEN + room.between(-0.4, 0.4), Math.sqrt(k / many) * kind.spread * room.between(0.85, 1.15)];
      return many > 1 ? round(a, r) : [0, 0, 0];
    });
    if (on) s.level(2, () => (on.turf ? hump : rock)(s, on.high / METRES, look === BUNCH ? kind.spread : kind.spread * 0.75, feet));
    feet.forEach((at, k) => {
      const d = s.dice(`plant ${k}`);
      const tall = (kind.high / METRES) * 0.94 * (k ? d.between(0.72, 1) : 1);
      s.growFrom(at, () => s.level(2, () => kind.draw({ s, d, at, tall, k, lone: many === 1 })));
    });
    return { plant: s.done() };
  },
  joins: sow(kind, BUNCH, (kind.on?.high ?? 0) / METRES),
});
export const wild: readonly Thing[] = KINDS.map(thingOf);
