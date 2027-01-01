import type { Dice } from '../lib/dice.ts';
import { mix } from '../lib/numbers.ts';
// The boughs on the sheet of leaves, drawn from photographs in references/plants: maple-2 for the five toothed lobes and
// their veins, birch-2 for small leaves on hanging twigs, spruce-2 for fringes with pale new tips, larch-3 for its tufts.
// Shapes are kept broad: anything finer than a dot on the screen would crawl as you move.

type Pen = CanvasRenderingContext2D;
type Spot = readonly [x: number, y: number];
const [LEAFY, WOODY] = [1, 0];
/** While only the middles are drawn: the one colour of the leaf in hand, which says where on the sheet its middle lies. */
let middle: string | null = null;
let used: Set<number> | null = null;
/** Canvas is off by one here and there where a colour is laid over itself. So only every third is used, and the rest are set right. */
const STEP = 3;
const evened = (v: number): number => Math.round(v / STEP) * STEP;
/** Before each leaf: where its middle is. */
export function mark(g: Pen, [x, y]: Spot): void {
  if (!used) return;
  const p = g.getTransform().transformPoint({ x, y });
  const [r, b] = [evened((p.x / g.canvas.width) * 255), evened((p.y / g.canvas.height) * 255)];
  used.add(r * 256 + b);
  middle = `rgb(${r},${b},255)`;
}
/** Draws leaves as flat shapes that say where their middles are, in place of what they look like. Canvas blends two that meet, which
 * would be the middle of neither, so those dots are given to one of them. So are two dots all round, for the soft edge of a leaf. */
export function middles(g: Pen, draw: () => void): void {
  used = new Set();
  draw();
  const all = g.getImageData(0, 0, g.canvas.width, g.canvas.height);
  const { data, width } = all;
  const whole = new Int32Array(data.length / 4);
  for (let k = 0; k < whole.length; k++) {
    const key = evened(data[k * 4]) * 256 + evened(data[k * 4 + 1]);
    whole[k] = data[k * 4 + 3] > 250 && used.has(key) ? key : -1;
  }
  for (let round = 0; round < 3; round++) {
    const was = whole.slice();
    for (let k = width; k < whole.length - width; k++) {
      if (was[k] < 0) whole[k] = Math.max(was[k - 1], was[k + 1], was[k - width], was[k + width]);
    }
  }
  whole.forEach((key, k) => data.set(key < 0 ? [0, 0, 0, 0] : [key >> 8, key & 255, 255, 255], k * 4));
  g.putImageData(all, 0, 0);
  used = middle = null;
}
/** How light a mark is, from 0 to 1. The season gives leaves their colour; what is wood says so by having no green in it. */
export const ink = (v: number, leafy = LEAFY): string => {
  if (middle) return middle;
  const c = Math.round(Math.max(0, Math.min(1, v)) * 255);
  return `rgb(${c},${c * leafy},${c * leafy})`;
};
const DEG = Math.PI / 180;
const polar = (deg: number, r: number): Spot => [Math.cos(deg * DEG) * r, Math.sin(deg * DEG) * r];

function path(g: Pen, spots: readonly Spot[], closed = true): void {
  g.beginPath();
  spots.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (closed) g.closePath();
}
/** A line that thins out towards its end. */
function twig(g: Pen, spots: readonly Spot[], wide: number, color: string): void {
  g.strokeStyle = color;
  g.lineCap = 'round';
  for (let k = 1; k < spots.length; k++) {
    g.lineWidth = wide * mix(1, 0.45, k / spots.length);
    path(g, [spots[k - 1], spots[k]], false);
    g.stroke();
  }
}
/** One leaf or shoot, `long` from its stalk to its tip. */
const at = (g: Pen, [x, y]: Spot, turn: number, size: number, draw: () => void, long = size): void => {
  mark(g, [x + (Math.cos(turn) * long) / 2, y + (Math.sin(turn) * long) / 2]);
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(size, size);
  draw();
  g.restore();
};

/** A blade of a leaf from its stalk along x, one long: a shaded half, a light half, veins, and an edge that parts it from the next. */
function blade(g: Pen, edge: readonly Spot[], veins: readonly (readonly [Spot, Spot])[], light: number): void {
  g.lineJoin = 'round';
  path(g, edge);
  g.strokeStyle = ink(light * 0.45);
  g.lineWidth = 0.05;
  g.stroke();
  g.fillStyle = ink(light);
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = ink(light * 0.82);
  g.fillRect(-1, 0, 3, 1.5);
  g.strokeStyle = ink(light * 1.22);
  g.lineCap = 'round';
  veins.forEach(([from, to], k) => {
    g.lineWidth = k ? 0.024 : 0.036;
    path(g, [from, to], false);
    g.stroke();
  });
  g.restore();
}

const LOBES = [[-112, 0.52], [-54, 0.86], [0, 1], [54, 0.86], [112, 0.52]] as const;
const HEART = 0.1; // how far along the leaf its veins part
const mapleEdge: readonly Spot[] = [[0, 0] as Spot, ...LOBES.flatMap(([way, long], k) => {
  const teeth = ([[-19, 0.6], [-15, 0.77], [-8, 0.8], [0, 1], [8, 0.8], [15, 0.77], [19, 0.6]] as const).map(([a, r]) => polar(way + a, r * long));
  const next = LOBES[k + 1];
  return next ? [...teeth, polar((way + next[0]) / 2, 0.4 * Math.min(long, next[1]) + 0.08)] : teeth;
})].map(([x, y]) => [x + (x || y ? HEART : 0), y]);
const mapleVeins = [2, 1, 3, 0, 4].flatMap((k): (readonly [Spot, Spot])[] => {
  const [way, long] = LOBES[k];
  const out = (deg: number, r: number): Spot => [polar(deg, r)[0] + HEART, polar(deg, r)[1]];
  return [[[HEART, 0], out(way, long * 0.92)], [out(way, long * 0.45), out(way - 14, long * 0.72)], [out(way, long * 0.45), out(way + 14, long * 0.72)]];
});
/** The five-lobed leaf of a sycamore maple. */
export const mapleLeaf = (g: Pen, spot: Spot, turn: number, size: number, light: number): void =>
  at(g, spot, turn, size, () => blade(g, mapleEdge, mapleVeins, light));

const TEETH = 7;
const half = (t: number): number => 0.4 * (t < 0.3 ? Math.sqrt(t / 0.3) : ((1 - t) / 0.7) ** 0.85);
const side = (m: number): Spot[] => Array.from({ length: TEETH }, (_, k) => k + 1).flatMap((k): Spot[] => {
  const t = k / (TEETH + 1);
  return [[t - 0.05, m * half(t - 0.05) * 0.95], [t + 0.02, m * (half(t) + 0.035)]];
});
const birchEdge: readonly Spot[] = [[0, 0], ...side(-1), [1, 0], ...side(1).reverse()];
const birchVeins: readonly (readonly [Spot, Spot])[] = [[[0, 0], [0.95, 0]],
  ...[0.12, 0.32, 0.52].flatMap((t) => [-1, 1].map((m): readonly [Spot, Spot] => [[t, 0], [t + 0.22, m * half(t + 0.2) * 0.85]]))];
/** The small toothed leaf of a silver birch, broad near its stalk and drawn out to a point. */
export const birchLeaf = (g: Pen, spot: Spot, turn: number, size: number, light: number): void =>
  at(g, spot, turn, size, () => blade(g, birchEdge, birchVeins, light));

/** A soft tuft of larch needles, fanning out from its knob. */
export function larchTuft(g: Pen, spot: Spot, turn: number, size: number, light: number): void {
  const NEEDLES = 13;
  at(g, spot, turn, size, () => {
    g.lineCap = 'round';
    for (const [wide, by] of [[0.15, 0.55], [0.09, 1]] as const) { // first a dark edge, then the needles over it
      for (let k = 0; k < NEEDLES; k++) {
        const t = (k / (NEEDLES - 1)) * 2 - 1;
        g.strokeStyle = ink(light * by * mix(1.12, 0.82, Math.abs(t)));
        g.lineWidth = wide;
        path(g, [[0, 0], polar(t * 88, k % 2 ? 1 : 0.84)], false);
        g.stroke();
      }
    }
  });
}

/** A shoot of spruce: needles close along both sides, a brown twig between them, and a pale new tip. */
function spruceShoot(g: Pen, from: Spot, turn: number, long: number, light: number): void {
  const wide = 11.5;
  at(g, from, turn, 1, () => {
    const needles = (thick: number, by: number): void => {
      for (let x = 0; x < long; x += 7) {
        const t = x / long;
        const w = wide * Math.min(1, 0.55 + t * 2) * (t > 0.75 ? mix(1, 0.45, (t - 0.75) * 4) : 1);
        g.lineWidth = thick;
        g.strokeStyle = ink(light * by * (t > 0.8 ? 1.4 : mix(0.86, 1.05, t)));
        for (const m of [-1, 1]) {
          path(g, [[x, 0], [x + 12, m * w]], false);
          g.stroke();
        }
      }
    };
    g.lineCap = 'round';
    needles(8, 0.42);
    needles(3.6, 1.08);
    twig(g, [[0, 0], [long * 0.8, 0]], 2.6, ink(light * 0.55, WOODY));
  }, long);
}

const curve = (a: Spot, b: Spot, c: Spot, t: number): Spot => {
  const along = (k: 0 | 1): number => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k];
  return [along(0), along(1)];
};
interface Limb { readonly from: Spot; readonly by: Spot; readonly to: Spot }
const walk = ({ from, by, to }: Limb, t: number): { spot: Spot; way: number } => {
  const [p, q] = [curve(from, by, to, t), curve(from, by, to, t + 0.01)];
  return { spot: p, way: Math.atan2(q[1] - p[1], q[0] - p[0]) };
};
const wood = (g: Pen, limb: Limb, wide: number): void => {
  mark(g, walk(limb, 0.5).spot);
  twig(g, Array.from({ length: 9 }, (_, k) => walk(limb, k / 8).spot), wide, ink(0.62, WOODY));
};

/** Each is drawn in a square 512 dots wide, hanging from the middle of its upper half. */
export const BOUGHS: readonly ((g: Pen, d: Dice) => void)[] = [
  (g, d) => { // maple: leaves in tiers like roof tiles, the lower ones behind
    const many = 30;
    for (let k = 0; k < 5; k++) wood(g, { from: [256, 210], by: polarFrom([256, 210], k * 72 + 20, 60), to: polarFrom([256, 210], k * 72 + 8, 125) }, 7);
    for (let k = 0; k < many; k++) {
      const t = 1 - k / many;
      const [a, r] = [k * 2.39996, Math.sqrt(t) * 148];
      const spot: Spot = [250 + Math.cos(a) * r, 250 + Math.sin(a) * r * 0.95];
      const out = Math.atan2(Math.sin(a) * r + 70, Math.cos(a) * r); // away from the middle, and drooping
      mapleLeaf(g, spot, out + d.between(-0.45, 0.45), d.between(72, 100), mix(0.92, 0.58, t) * d.between(0.9, 1.08));
    }
  },
  (g, d) => { // birch: thin twigs that hang, with leaves to either side
    for (let k = 0; k < 13; k++) {
      const x = 256 + (((k * 5) % 13) / 6 - 1) * 175;
      const limb: Limb = { from: [mix(256, x, 0.45), d.between(28, 70)], by: [x, 90], to: [x + d.between(-24, 24), d.between(390, 455)] };
      wood(g, { ...limb, to: walk(limb, 0.93).spot }, 3);
      const light = mix(0.62, 0.95, k / 12);
      for (let j = 0; j < 9; j++) {
        const { spot, way } = walk(limb, (j + 0.6) / 9.4);
        birchLeaf(g, spot, way + (j % 2 ? 1 : -1) * d.between(0.45, 0.95), d.between(44, 60), light * d.between(0.88, 1.1));
      }
    }
  },
  (g, d) => { // spruce: a flat spray, its side shoots set forward like the bones of a fish, and all of it sinking under its weight
    const ends: readonly Spot[] = [[74, 214], [440, 236], [120, 372], [402, 352], [250, 440]];
    ends.forEach((to, i) => {
      const limb: Limb = { from: [256, 92], by: [mix(256, to[0], 0.6), mix(92, to[1], 0.22)], to };
      const light = mix(0.6, 0.92, i / 4);
      const MANY = 13;
      wood(g, limb, 6);
      for (let k = 0; k < MANY; k++) {
        const { spot, way } = walk(limb, (k + 0.4) / MANY);
        const out = way + (k % 2 ? 1 : -1) * d.between(0.5, 0.85);
        spruceShoot(g, spot, mix(out, Math.PI / 2, 0.3), d.between(84, 146) * mix(1.1, 0.7, k / MANY), light * d.between(0.86, 1.1));
      }
      const end = walk(limb, 0.94);
      spruceShoot(g, end.spot, end.way, d.between(56, 74), light * 1.05);
    });
  },
  (g, d) => { // larch: long drooping twigs, set with tufts like small brushes
    const ends: readonly Spot[] = [[58, 240], [118, 392], [232, 454], [352, 416], [450, 268], [170, 300], [330, 300]];
    ends.forEach((to, i) => {
      const limb: Limb = { from: [256, 76], by: [mix(256, to[0], 0.75), mix(76, to[1], 0.12)], to };
      wood(g, limb, 6);
      const light = mix(0.64, 0.98, i / 6);
      for (let k = 0; k < 8; k++) {
        const { spot, way } = walk(limb, (k + 0.9) / 8.9);
        const m = k % 2 ? 1 : -1;
        larchTuft(g, spot, way + m * d.between(0.6, 1.1), d.between(38, 50), light * d.between(0.9, 1.08));
      }
      larchTuft(g, to, walk(limb, 0.98).way, 46, light);
    });
    larchTuft(g, [256, 80], -Math.PI / 2, 52, 0.9);
  },
];
function polarFrom([x, y]: Spot, deg: number, r: number): Spot {
  const [a, b] = polar(deg, r);
  return [x + a, y + b];
}
/** Each kind of leaf by itself, in a square 128 dots wide. */
export const ALONE: readonly ((g: Pen) => void)[] = [
  (g) => mapleLeaf(g, [14, 64], 0, 86, 0.92),
  (g) => birchLeaf(g, [10, 64], 0, 108, 0.92),
  (g) => larchTuft(g, [34, 64], 0, 60, 0.92),
  (g) => { // the top of a spruce
    for (const m of [-1, 1]) spruceShoot(g, [8, 64], m * 0.5, 62, 0.8);
    spruceShoot(g, [4, 64], 0, 112, 0.95);
  },
];
