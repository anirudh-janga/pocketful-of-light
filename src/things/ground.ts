import type { Thing } from '../core/thing.ts';
import { carve } from '../core/carved.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { stand } from '../lib/matrix.ts';
import { about } from '../abilities/year.ts';
import { TAU, hills, noise, smooth } from '../lib/numbers.ts';
// Small things that lie or grow on the ground.
/** Lying flat on a surface that faces this way. */
const facing = (at: V3, [x, y, z]: V3): Mat4 => stand(...at, Math.atan2(x, z), 1, Math.atan2(Math.hypot(x, z), y));

export const boulder: Thing = {
  id: 'boulder', name: 'Boulder', group: 'Land', variants: 4, solid: 0.45, size: { wide: 3, high: 2 },
  carving: () => import('./shapes/boulder.json', { with: { type: 'json' } }).then((file) => file.default),
  recipe(_look, seed, level, carving) {
    const s = new Shaper(seed, level);
    const d = s.dice('shape');
    const color = d.pick(['#a59d93', '#978f88', '#b2a99b', '#8f8a86']);
    const moss = d.pick(['#6f8445', '#7a8c4c', '#66803f']);
    const spots = carve(s, carving!, seed - 1, { rock: { color, kind: 'rock' }, moss: { color: moss, kind: 'fur' } });
    s.level(3, () => { // lichen
      for (const { at, way } of spots) {
        const r = d.between(0.018, 0.045);
        const paint: Paint = { color: d.pick(['#c9c096', '#b4b48c', '#d2ccb2']), kind: 'rock' };
        s.frame(facing(at, way), () => s.ball([0, 0, 0], [r, r * 0.12, r * d.between(0.6, 1)], paint, 9, 3, 0.4));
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

const STEM: Paint = { color: '#6f9a45', kind: 'flower' };
interface Bloom { name: string; colors: readonly string[]; heart: string; petals: number; long: number; wide: number; cup: number; tall: number; many: number
  /** the first and the last season it flowers in: 0 spring, 1 summer, 2 autumn */
  from: number; to: number
  /** petals like bowls of thin paper, that overlap round a dark ring; and what else stands among them */
  paper?: { blotch: string; seed: string; buds: number; pods: number } }
const BLOOMS: readonly Bloom[] = [
  { name: 'Ox-eye daisies', colors: ['#fbf7ea'], heart: '#e9b02f', petals: 13, long: 0.034, wide: 0.011, cup: 0.12, tall: 0.24, many: 7, from: 1, to: 1 },
  { name: 'Poppies', colors: ['#d4241c', '#de3323', '#c91d1a'], heart: '#241d22', petals: 4, long: 0.043, wide: 0.04, cup: 0.5, tall: 0.23,
    many: 6, from: 1, to: 1,
    paper: { blotch: '#2a1418', seed: '#9fae72', buds: 3, pods: 1 } },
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
      s.frame(stand(...top, d.next() * TAU, 1, d.between(0.1, b.paper ? 0.95 : 0.5)), () => {
        if (b.paper) return void paper(s, b, b.paper, color, k);
        for (let p = 0; p < b.petals; p++) {
          s.frame(stand(0, 0, 0, (p / b.petals) * TAU, 1, -b.cup), () => petal(s, b, color));
        }
        s.ball([0, 0.004, 0], [b.long * 0.3, b.long * 0.18, b.long * 0.3], { color: b.heart, kind: 'flower' }, 7, 4);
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
/** A poppy, open: two petals within two others, crumpled, each with a dark blotch at its foot. */
function paper(s: Shaper, b: Bloom, { blotch, seed }: NonNullable<Bloom['paper']>, color: string, k: number): void {
  const d = s.dice(`paper${k}`);
  const ROWS = [0, 0.34, 0.75, 1];
  for (let p = 0; p < b.petals; p++) {
    const inner = p % 2;
    const [reach, cup, wave] = [b.long * d.between(0.92, 1.08) * (inner ? 0.94 : 1), b.cup + inner * 0.14 + d.between(-0.08, 0.08), d.next() * TAU];
    const spot = (row: number, u: number): V3 => { // u goes from -1 to 1 across the petal
      const v = ROWS[row];
      const crumple = Math.sin(u * 5.2 + wave) * 0.1 * v * v;
      const r = reach * v * (1 - 0.13 * u * u * v + crumple * 0.6);
      const a = u * 1.02;
      return [Math.sin(a) * r, reach * (cup * v ** 1.7 + crumple), Math.cos(a) * r];
    };
    s.frame(stand(0, 0, 0, (p / b.petals) * TAU, 1), () => {
      for (let row = 0; row < 3; row++) {
        for (let c = 0; c < 4; c++) {
          const [u, w] = [c / 2 - 1, (c + 1) / 2 - 1];
          const four = row ? [spot(row, u), spot(row + 1, u), spot(row + 1, w), spot(row, w)] : [spot(0, 0), spot(1, u), spot(1, w)];
          const paint: Paint = { color: row === 0 && (c === 1 || c === 2) ? blotch : color, kind: 'flower' };
          s.face(four, paint);
          s.face([...four].reverse(), { color, kind: 'flower' }); // the blotch does not show from below
        }
      }
    });
  }
  s.ball([0, 0.007, 0], [b.long * 0.13, b.long * 0.2, b.long * 0.13], { color: seed, kind: 'flower' }, 8, 4);
  s.level(3, () => {
    for (let q = 0; q < 14; q++) { // the ring of dark stamens
      const [a, out] = [(q / 14) * TAU + d.between(-0.15, 0.15), b.long * d.between(0.24, 0.36)];
      const tip: V3 = [Math.sin(a) * out, 0.011 + d.between(0, 0.004), Math.cos(a) * out];
      s.tube([Math.sin(a) * out * 0.3, 0.006, Math.cos(a) * out * 0.3], tip, 0.0006, 0.0006, { color: b.heart, kind: 'flower' }, 3, false);
      s.ball(tip, [0.0017, 0.0013, 0.0017], { color: b.heart, kind: 'flower' }, 5, 3);
    }
  });
}
/** What stands among the open poppies: buds hanging from a bent neck, and pods with a flat lid. */
function among(s: Shaper, { seed, buds, pods }: NonNullable<Bloom['paper']>, tall: number): void {
  s.level(2, () => {
    const d = s.dice('buds');
    for (let k = 0; k < buds + pods; k++) {
      const [a, r, way] = [d.next() * TAU, Math.sqrt(d.next()) * 0.3, d.next() * TAU];
      const [at, high]: [V3, number] = [[Math.cos(a) * r, 0, Math.sin(a) * r], tall * d.between(1, 1.45)];
      const out = (o: number, y: number): V3 => [at[0] + Math.sin(way) * o, y, at[2] + Math.cos(way) * o];
      s.growFrom(at, () => {
        s.tube(at, out(0.02, high), 0.0045, 0.003, STEM, 4, false);
        if (k < buds) {
          s.tube(out(0.02, high), out(0.034, high + 0.006), 0.003, 0.003, STEM, 4, false);
          s.tube(out(0.034, high + 0.006), out(0.042, high - 0.012), 0.003, 0.003, STEM, 4, false);
          s.ball(out(0.044, high - 0.026), [0.0095, 0.018, 0.0095], { color: '#7f9a55', kind: 'flower' }, 7, 5);
        } else {
          s.ball(out(0.02, high + 0.01), [0.0105, 0.015, 0.0105], { color: seed, kind: 'flower' }, 8, 5);
          s.tube(out(0.02, high + 0.022), out(0.02, high + 0.026), 0.0115, 0.0105, { color: '#7d7a4e', kind: 'flower' }, 8);
        }
      });
    }
  });
}
function petal(s: Shaper, b: Bloom, color: string): void {
  const [l, w] = [b.long, b.wide];
  const edge: V3[] = [[0, 0, 0], [w * 0.7, 0.002, l * 0.4], [w * 0.62, 0, l * 0.85], [0, -0.001, l], [-w * 0.62, 0, l * 0.85], [-w * 0.7, 0.002, l * 0.4]];
  const paint: Paint = { color, kind: 'flower' };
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
    if (b.paper) among(s, b.paper, b.tall);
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
        if (y > 24 || land.slope(x, z) > 0.6 || !site.open(x, z, 0.7) || land.toFloor(x, z) < 0.6 || land.gap(land.shade, x, z) > 0.5) continue;
        if (!site.free(x, z, 0.25)) continue; // another flower has it
        const kind = Math.floor(noise(x / 16 + 51, z / 16) * 0.999 * 7) % BLOOMS.length;
        const look = d.chance(0.8) ? kind : Math.floor(d.next() * BLOOMS.length);
        if (!site.mown(x, z)) site.put({ x, z, y, turn, size, look, seed: (k % 3) + 1 });
      }
    },
  },
};
