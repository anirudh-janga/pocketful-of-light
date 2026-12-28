import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import type { V3 } from '../lib/matrix.ts';
import { stand } from '../lib/matrix.ts';
import { about } from '../abilities/year.ts';
import { TAU, hills, noise, smooth } from '../lib/numbers.ts';
// Small things that lie or grow on the ground.
export const boulder: Thing = {
  id: 'boulder', name: 'Boulder', group: 'Land', variants: 4, solid: 0.45, size: { wide: 3, high: 2 },
  recipe(_look, seed, level) {
    const s = new Shaper(seed, level);
    const d = s.dice('shape');
    const color = d.pick(['#a59d93', '#978f88', '#b2a99b', '#8f8a86']);
    s.ball([0, 0.13, 0], [0.5, 0.36, d.between(0.36, 0.5)], { color, kind: 'rock' }, 9, 6, 0.32);
    s.level(2, () => {
      for (let k = 0; k < 3; k++) {
        const a = d.next() * TAU;
        const r = d.between(0.08, 0.17);
        s.ball([Math.cos(a) * 0.56, r * 0.3, Math.sin(a) * 0.56], [r, r * 0.7, r], { color, kind: 'rock' }, 7, 5, 0.35);
      }
    });
    s.level(3, () => { // lichen
      for (let k = 0; k < 14; k++) {
        const [a, b] = [d.next() * TAU, d.between(0.2, 1.1)];
        const at: V3 = [Math.sin(b) * Math.cos(a) * 0.47, 0.13 + Math.cos(b) * 0.345, Math.sin(b) * Math.sin(a) * 0.4];
        const r = d.between(0.02, 0.05);
        s.ball(at, [r, r * 0.35, r], { color: d.pick(['#c7bd72', '#8fa05c', '#d8d3b8']), kind: 'rock' }, 7, 4, 0.2);
      }
    });
    return { boulder: s.done() };
  },
  joins: {
    plants(site) {
      const d = site.dice('boulders');
      const { land } = site;
      for (let k = 0; k < 2600; k++) {
        const [x, z, luck, size] = [d.between(-172, 172), d.between(-172, 172), d.next(), d.between(0.5, 2) ** 1.4];
        const y = land.at(x, z);
        const wet = land.gap(land.toWater, x, z);
        const banks = wet > 0.2 && wet < 2 && Math.hypot(x, z) > 48 ? 0.5 : 0;
        const high = smooth(10, 34, y) * 0.35 + smooth(-112, -145, z) * smooth(46, 20, Math.abs(x + 18)) * 0.5;
        if (luck > 0.012 + high + banks || land.map.ice(x, z) > 0 || wet < 0.2) continue;
        if (land.gap(land.toRail, x, z) < 2.5 || land.gap(land.toLane, x, z) < 1.3 || land.gap(land.toHome, x, z) < 1) continue;
        const small = banks > 0 ? size * 0.45 : size;
        if (!site.free(x, z, small * 0.5)) continue;
        site.take(x, z, small * 0.5);
        site.put({ x, z, y: y - 0.05 * small, turn: d.next() * TAU, size: small, seed: (k % 4) + 1 });
      }
    },
  },
};

const STEM: Paint = { color: '#6f9a45', kind: 'stem' };
interface Bloom { name: string; colors: readonly string[]; heart: string; petals: number; long: number; wide: number; cup: number; tall: number; many: number
  /** the first and the last season it flowers in: 0 spring, 1 summer, 2 autumn */
  from: number; to: number }
const BLOOMS: readonly Bloom[] = [
  { name: 'Ox-eye daisies', colors: ['#fbf7ea'], heart: '#e9b02f', petals: 13, long: 0.034, wide: 0.011, cup: 0.12, tall: 0.24, many: 7, from: 1, to: 1 },
  { name: 'Poppies', colors: ['#d8392b', '#e04a34'], heart: '#2f2a2c', petals: 5, long: 0.04, wide: 0.034, cup: 0.65, tall: 0.23, many: 5, from: 1, to: 1 },
  { name: 'Bellflowers', colors: ['#5d6fc4', '#7382d2'], heart: '#f1e8c4', petals: 6, long: 0.033, wide: 0.018, cup: 1.05, tall: 0.2, many: 8, from: 1, to: 1 },
  { name: 'Buttercups', colors: ['#f4c51f', '#f8d23c'], heart: '#d9a51a', petals: 5, long: 0.02, wide: 0.018, cup: 0.55, tall: 0.2, many: 10, from: 0, to: 1 },
  { name: 'Pink campion', colors: ['#e07aa0', '#ec94b2'], heart: '#fbe3e8', petals: 5, long: 0.024, wide: 0.02, cup: 0.25, tall: 0.24, many: 8,
    from: 0, to: 2 },
];

/** One flower on its stem. Petals are set round the heart as real ones are. */
function bloom(s: Shaper, b: Bloom, at: V3, k: number): void {
  const d = s.dice(`flower${k}`);
  const tall = b.tall * d.between(1.15, 1.7); // they have to reach the light over the grass
  const [lean, way] = [d.between(0.02, 0.07), d.next() * TAU];
  const top: V3 = [at[0] + Math.cos(way) * lean, tall, at[2] + Math.sin(way) * lean];
  s.growFrom(at, () => {
    s.level(2, () => {
      s.tube(at, top, 0.005, 0.0035, STEM, 4, false);
      const color = d.pick(b.colors);
      s.frame(stand(...top, d.next() * TAU, 1, d.between(0.1, 0.5)), () => {
        for (let p = 0; p < b.petals; p++) {
          s.frame(stand(0, 0, 0, (p / b.petals) * TAU, 1, -b.cup), () => petal(s, b, color));
        }
        s.ball([0, 0.004, 0], [b.long * 0.3, b.long * 0.18, b.long * 0.3], { color: b.heart, kind: 'stem' }, 7, 4);
      });
    });
    s.level(3, () => {
      for (const t of [0.25, 0.5]) {
        const a = d.next() * TAU;
        const [x, z] = [at[0] + Math.cos(way) * lean * t, at[2] + Math.sin(way) * lean * t];
        const out: V3 = [x + Math.cos(a) * 0.055, tall * t + 0.04, z + Math.sin(a) * 0.055];
        const side: V3 = [Math.sin(a) * 0.01, 0, -Math.cos(a) * 0.01];
        const mid: V3 = [(x + out[0]) / 2, tall * t + 0.03, (z + out[2]) / 2];
        const leaf = [[x, tall * t, z], [mid[0] + side[0], mid[1], mid[2] + side[2]], out, [mid[0] - side[0], mid[1], mid[2] - side[2]]] as const;
        s.face(leaf, STEM);
        s.face([...leaf].reverse(), STEM);
      }
    });
  });
}
function petal(s: Shaper, b: Bloom, color: string): void {
  const [l, w] = [b.long, b.wide];
  const edge: V3[] = [[0, 0, 0], [w * 0.7, 0.002, l * 0.4], [w * 0.62, 0, l * 0.85], [0, -0.001, l], [-w * 0.62, 0, l * 0.85], [-w * 0.7, 0.002, l * 0.4]];
  const paint: Paint = { color, kind: 'stem' };
  s.face(edge, paint);
  s.face([...edge].reverse(), paint);
}

export const flowers: Thing = {
  id: 'flowers', name: 'Wild flowers', group: 'Flowers', looks: BLOOMS.map((b) => b.name), variants: 3, size: { high: 1.1 },
  about: (look, year) => about(year, BLOOMS[look].from, BLOOMS[look].to),
  recipe(look, seed, level) {
    const s = new Shaper(seed, level);
    const d = s.dice('bunch');
    const b = BLOOMS[look];
    for (let k = 0; k < b.many; k++) {
      const [a, r] = [d.next() * TAU, Math.sqrt(d.next()) * 0.32];
      bloom(s, b, [Math.cos(a) * r, 0, Math.sin(a) * r], k);
    }
    return { flowers: s.done() };
  },
  joins: {
    plants(site) {
      const d = site.dice('meadow');
      const { land } = site;
      for (let k = 0; k < 30000; k++) {
        const [x, z, luck, turn, size] = [d.between(-150, 150), d.between(-150, 150), d.next(), d.next() * TAU, d.between(1.1, 1.4)];
        const patch = smooth(0.5, 0.66, hills(x / 11 + 20, z / 11, 3));
        if (luck > 0.05 + patch * 0.62) continue;
        const y = land.at(x, z);
        if (y > 24 || land.slope(x, z) > 0.6 || !site.open(x, z, 0.7) || land.gap(land.shade, x, z) > 0.5) continue;
        const kind = Math.floor(noise(x / 16 + 51, z / 16) * 0.999 * 7) % BLOOMS.length;
        site.put({ x, z, y, turn, size, look: d.chance(0.8) ? kind : Math.floor(d.next() * BLOOMS.length), seed: (k % 3) + 1 });
      }
    },
  },
};
