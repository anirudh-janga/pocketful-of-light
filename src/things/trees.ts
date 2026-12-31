import type { Site } from '../world/site.ts';
import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { LeafLook, Paint } from '../core/shape.ts';
import type { Leaf } from '../style/paint.ts';
import type { Dice } from '../lib/dice.ts';
import type { V3 } from '../lib/matrix.ts';
import { TAU, hills, mix, smooth } from '../lib/numbers.ts';
// Trees. From afar a quarter of the leaves stand in for all of them, each drawn larger. As you
// come closer the others grow in while those shrink to their own size.
const FAR = 1.75;
/** How far a bough may hang from straight down, in radians, to either side. */
const HANG = 0.45;

interface Crown { colors: readonly string[]; year: LeafLook['year']; tile: Leaf; fallen: Leaf; size: number }

/** One leafy card: every fourth is there from afar, the rest come closer by. */
function foliage(s: Shaper, k: number, at: V3, normal: V3, crown: Crown, size: number, shade: number, color: string, turn: number): void {
  const level = k % 4 === 0 ? 1 : k % 4 === 2 ? 2 : 3;
  s.leaf(at, size, normal, crown.tile, { color, shade, level, far: level === 1 ? FAR : 1.2, year: crown.year, hang: 1 }, turn);
}

/** A few single leaves on their way down. They are only seen in autumn. */
function falling(s: Shaper, many: number, crown: Crown, spot: (d: Dice) => V3): void {
  const d = s.dice('falling');
  for (let k = 0; k < many; k++) {
    s.leaf(spot(d), d.between(0.045, 0.065), [0, 1, 0], crown.fallen, { color: crown.colors[0], level: 2, year: 'falling' }, d.next() * TAU);
  }
}

/** A bough: out from the trunk first, and then up towards the light. */
function limb(s: Shaper, from: V3, to: V3, thick: number, bark: Paint): void {
  const PIECES = 4;
  const spot = (t: number): V3 => {
    const sag = Math.sin(t * Math.PI) * 0.16 * Math.hypot(to[0] - from[0], to[2] - from[2]);
    return [mix(from[0], to[0], t), mix(from[1], to[1], t) - sag, mix(from[2], to[2], t)];
  };
  for (let k = 0; k < PIECES; k++) {
    s.tube(spot(k / PIECES), spot((k + 1) / PIECES), mix(thick, 0.015, k / PIECES), mix(thick, 0.015, (k + 1) / PIECES), bark, 5, false);
  }
}

/** The twigs that hold a cloud of leaves up. In summer they are hidden; in winter they are the tree. */
function twigs(s: Shaper, name: string, at: V3, rx: number, ry: number, bark: Paint): void {
  const d = s.dice(name);
  const many = 7;
  for (let k = 0; k < many; k++) {
    const u = mix(-0.35, 0.98, (k + d.next()) / many);
    const a = k * 2.39996 + d.next();
    const q = Math.sqrt(1 - u * u);
    const tip = (more: number, up: number, by: number): V3 => [at[0] + Math.cos(a + more) * q * rx * by, at[1] + (u + up) * ry * by,
      at[2] + Math.sin(a + more) * q * rx * by];
    const [mid, end] = [tip(d.between(-0.25, 0.25), 0.05, 0.5), tip(0, 0.12, d.between(0.85, 1))];
    s.tube(at, mid, 0.016, 0.011, bark, 3, false);
    s.tube(mid, end, 0.011, 0.003, bark, 3, false);
    s.level(2, () => {
      for (const side of [-1, 1]) {
        s.tube(mid, tip(side * d.between(0.35, 0.6), d.between(0, 0.3), d.between(0.75, 0.95)), 0.008, 0.002, bark, 3, false);
      }
    });
    s.level(3, () => {
      for (let j = 0; j < 4; j++) {
        const t = d.between(0.2, 0.8);
        const from: V3 = [mix(mid[0], end[0], t), mix(mid[1], end[1], t), mix(mid[2], end[2], t)];
        const to = tip(d.between(-0.6, 0.6), d.between(-0.05, 0.35), d.between(0.8, 1.02));
        s.tube(from, [mix(from[0], to[0], 0.6), mix(from[1], to[1], 0.6), mix(from[2], to[2], 0.6)], 0.005, 0.0015, bark, 3, false);
      }
    });
  }
}

/** Leaves over the outside of a ball, darker underneath. */
function cloud(s: Shaper, name: string, at: V3, rx: number, ry: number, many: number, crown: Crown): void {
  const d = s.dice(name);
  for (let k = 0; k < many; k++) {
    const u = mix(-0.75, 1, (k + d.next()) / many);
    const a = k * 2.39996 + d.next() * 0.8;
    const q = Math.sqrt(1 - u * u);
    const n: V3 = [Math.cos(a) * q, u, Math.sin(a) * q];
    const f = d.between(0.78, 1.06);
    foliage(s, k, [at[0] + n[0] * rx * f, at[1] + u * ry * f, at[2] + n[2] * rx * f], n, crown,
      crown.size * d.between(0.75, 1.2), mix(0.66, 1.06, u * 0.5 + 0.5) * d.between(0.92, 1.08), d.pick(crown.colors), d.between(-HANG, HANG));
  }
}

function conifer(kind: 'spruce' | 'larch') {
  const larch = kind === 'larch';
  const crown: Crown = larch
    ? { colors: ['#8fae5a', '#9dbb63', '#80a052'], year: 'turning', tile: 'larch', fallen: 'larchTuft', size: 0.3 }
    : { colors: ['#3d7350', '#47805a', '#356848', '#457b5f'], year: 'evergreen', tile: 'spruce', fallen: 'single', size: 0.33 };
  return (_look: number, seed: number, level: 1 | 2 | 3 | 4) => {
    const s = new Shaper(seed, level);
    const d = s.dice('shape');
    const tall = 5;
    const bark: Paint = { color: larch ? '#8a6148' : '#5f4a3b', kind: 'boards' };
    s.tube([0, -0.2, 0], [0, tall * 0.985, 0], 0.11, 0.009, bark, 8);
    s.level(3, () => { // roots
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU + d.next();
        s.tube([0, 0.14, 0], [Math.cos(a) * 0.27, -0.05, Math.sin(a) * 0.27], 0.06, 0.02, bark, 5);
      }
    });
    const rows = 14;
    const widest = larch ? 0.98 : 1.12;
    for (let j = 0; j < rows; j++) {
      const t = j / (rows - 1);
      const r = widest * Math.pow(1 - t, 0.85) * d.between(0.86, 1.08) + 0.07;
      const y = tall * mix(0.13, 0.95, t);
      if (!larch) s.tube([0, y - 0.07, 0], [0, y + 0.42 * (1 - t * 0.5), 0], r * 0.8, 0, { color: '#2f5c42' }, 9, false); // the dark heart
      const boughs = Math.max(3, Math.round(7 * (1 - t * 0.6)));
      for (let b = 0; b < boughs; b++) {
        const a = (b / boughs) * TAU + j * 0.7 + d.between(-0.2, 0.2);
        const long = r * d.between(0.85, 1.1);
        const droop = larch ? 0.05 : 0.16 * long;
        s.level(larch ? 1 : 3, () => s.tube([0, y + 0.06, 0], [Math.cos(a) * long * 0.9, y - droop, Math.sin(a) * long * 0.9], 0.018, 0.005, bark, 4, false));
        const cards = Math.max(3, Math.round((larch ? 6 : 5) * (long / widest) + 2));
        for (let k = 0; k < cards; k++) {
          const f = (k + 1) / cards;
          const spread = d.between(-0.3, 0.3) * (1.1 - f * 0.4);
          const at: V3 = [Math.cos(a + spread) * long * f, y - droop * f * f + d.between(-0.04, 0.06), Math.sin(a + spread) * long * f];
          const n: V3 = [Math.cos(a + spread) * 0.8, 0.6, Math.sin(a + spread) * 0.8];
          foliage(s, k + b + j, at, n, crown, crown.size * mix(1.1, 0.55, t) * d.between(0.8, 1.15), mix(0.72, 1.1, f), d.pick(crown.colors), d.between(-HANG, HANG));
        }
      }
    }
    s.leaf([0, tall * 0.965, 0], 0.17, [0, 1, 0], crown.tile, { color: crown.colors[1], level: 1, year: crown.year, hang: 1 }, Math.PI);
    if (larch) {
      falling(s, 10, crown, (f) => {
        const [a, up] = [f.next() * TAU, f.next()];
        return [Math.cos(a) * 0.9 * (1 - up), tall * mix(0.2, 0.8, up), Math.sin(a) * 0.9 * (1 - up)];
      });
    }
    return { tree: s.done() };
  };
}

function broadleaf(kind: 'birch' | 'maple') {
  const birch = kind === 'birch';
  const crown: Crown = birch
    ? { colors: ['#a3c75c', '#93b953', '#b4d06c'], year: 'turning', tile: 'birch', fallen: 'birchLeaf', size: 0.27 }
    : { colors: ['#6f9f46', '#7dab4e', '#618f40'], year: 'turning', tile: 'maple', fallen: 'mapleLeaf', size: 0.34 };
  return (_look: number, seed: number, level: 1 | 2 | 3 | 4) => {
    const s = new Shaper(seed, level);
    const d = s.dice('shape');
    const bark: Paint = birch ? { color: '#eee8dc' } : { color: '#7f6a58', kind: 'boards' };
    const tall = birch ? 4.3 : 4;
    const fork = tall * (birch ? 0.5 : 0.36);
    const lean: V3 = [d.between(-0.18, 0.18), fork, d.between(-0.18, 0.18)];
    s.tube([0, -0.2, 0], lean, birch ? 0.085 : 0.17, birch ? 0.055 : 0.11, bark, 9);
    if (birch) {
      s.level(3, () => { // the dark marks on its bark
        for (let k = 0; k < 16; k++) {
          const [a, t] = [d.next() * TAU, d.between(0.05, 0.95)];
          s.box([lean[0] * t + Math.cos(a) * 0.066, fork * t, lean[2] * t + Math.sin(a) * 0.066], [0.05, 0.016, 0.05], { color: '#4b4340' });
        }
      });
    }
    // the trunk goes on up through the crown, thinner and thinner
    s.tube(lean, [lean[0] * 1.3, fork + tall * 0.2, lean[2] * 1.3], birch ? 0.055 : 0.11, birch ? 0.035 : 0.055, bark, 7, false);
    s.tube([lean[0] * 1.3, fork + tall * 0.2, lean[2] * 1.3], [lean[0], tall * 0.84, lean[2]], birch ? 0.035 : 0.055, 0.012, bark, 5, false);
    const clouds = birch ? 8 : 9;
    for (let k = 0; k < clouds; k++) {
      const a = k * 2.4 + d.next();
      const t = k / (clouds - 1);
      const out = (birch ? 0.62 : 1.05) * Math.sin(Math.PI * mix(0.25, 0.97, t)) * d.between(0.8, 1.1);
      const y = mix(fork * 1.15, tall * 0.86, t);
      const at: V3 = [lean[0] + Math.cos(a) * out, y, lean[2] + Math.sin(a) * out];
      const r = (birch ? 0.6 : 0.86) * mix(1, 0.75, t) * d.between(0.85, 1.12);
      limb(s, [lean[0], Math.min(fork * 0.93 + t * 0.9, y), lean[2]], at, mix(birch ? 0.04 : 0.075, 0.035, t), bark);
      twigs(s, `twigs${k}`, at, r, r * 0.8, bark);
      s.level(1, () => s.ball(at, [r * 0.66, r * 0.55, r * 0.66], { color: birch ? '#7f9f49' : '#4f7a38', kind: 'leafy' }, 7, 5));
      cloud(s, `cloud${k}`, at, r, r * 0.8, birch ? 44 : 58, crown);
    }
    falling(s, 16, crown, (f) => {
      const [a, out] = [f.next() * TAU, Math.sqrt(f.next()) * (birch ? 0.9 : 1.6)];
      return [Math.cos(a) * out, tall * f.between(0.45, 0.8), Math.sin(a) * out];
    });
    return { tree: s.done() };
  };
}

type Suits = (site: Site, x: number, z: number, y: number, slope: number) => number;
/** Puts trees where they would grow. `suits` says how likely, 0 to 1. */
function grove(kind: string, tries: number, room: number, suits: Suits, sheds = true) {
  return (site: Site): void => {
    const d = site.dice('grove');
    const half = site.land.map.wide / 2 - 5;
    for (let k = 0; k < tries; k++) {
      const [x, z, luck, size, turn] = [d.between(-half, half), d.between(-half, half), d.next(), d.between(0.72, 1.28), d.next() * TAU];
      const y = site.land.at(x, z);
      if (luck > suits(site, x, z, y, site.land.slope(x, z))) continue;
      if (!site.open(x, z, 2.6) || !site.free(x, z, room * size)) continue;
      if (site.land.map.ice(x, z) > 0) continue;
      site.take(x, z, room * size);
      site.put({ x, z, y: y - 0.05, turn, size, seed: (k % 3) + 1 });
      site.land.near(x, z, room * 1.9 * size, (i, gap) => {
        site.land.shade[i] = Math.max(site.land.shade[i], smooth(room * 1.9 * size, room * 0.7, gap));
        if (sheds) site.land.litter[i] = Math.max(site.land.litter[i], smooth(room * 1.9 * size, room * 0.9, gap));
      });
    }
    if (!kind) throw new Error('a grove needs a kind');
  };
}
const wood = (x: number, z: number): number => smooth(0.46, 0.6, hills(x / 30 + 60, z / 30, 3));

export const spruce: Thing = {
  id: 'spruce', name: 'Spruce', group: 'Trees and bushes', variants: 3, solid: 0.2, size: { high: 15, wide: 7.5 },
  recipe: conifer('spruce'),
  joins: {
    plants: grove('spruce', 15000, 0.75, (_s, x, z, y, slope) =>
      slope > 0.95 ? 0 : wood(x, z) * 0.5 * smooth(1, 6, y) * smooth(42, 30, y) + smooth(5, 14, y) * smooth(42, 28, y) * 0.42, false),
  },
};
export const larch: Thing = {
  id: 'larch', name: 'Larch', group: 'Trees and bushes', variants: 3, solid: 0.2, size: { high: 15, wide: 6.5 },
  recipe: conifer('larch'),
  joins: { plants: grove('larch', 5000, 0.8, (_s, _x, _z, y, slope) => (slope > 0.9 ? 0 : smooth(4, 12, y) * smooth(46, 34, y) * 0.3)) },
};
export const birch: Thing = {
  id: 'birch', name: 'Birch', group: 'Trees and bushes', variants: 3, solid: 0.2, size: { high: 13, wide: 7.5 },
  recipe: broadleaf('birch'),
  joins: { plants: grove('birch', 3400, 0.9, (_s, x, z, y, slope) => (slope > 0.6 ? 0 : (0.05 + wood(x + 90, z) * 0.24) * smooth(12, 6, y))) },
};
export const maple: Thing = {
  id: 'maple', name: 'Mountain maple', group: 'Trees and bushes', variants: 3, solid: 0.3, size: { high: 12, wide: 11 },
  recipe: broadleaf('maple'),
  joins: { plants: grove('maple', 2600, 1.25, (_s, x, z, y, slope) => (slope > 0.45 ? 0 : (0.045 + wood(x, z + 120) * 0.13) * smooth(10, 5, y))) },
};
