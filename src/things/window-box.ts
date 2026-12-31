import type { Paint, Shaper } from '../core/shape.ts';
import type { V3 } from '../lib/matrix.ts';
import { stand } from '../lib/matrix.ts';
import { TAU, mix } from '../lib/numbers.ts';
// Flowers that people have planted: in boxes under windows and on balconies, and in a trough on the platform.
// A box is open, with soil in it. The plants are drawn as leaves and blossom all through, with nothing solid
// behind them. They are taken in for the winter, and the soil is left.
const WOOD: Paint = { color: '#7a5133', kind: 'boards' };
const IRON: Paint = { color: '#3b4440', kind: 'metal' };
const SOIL: Paint = { color: '#4a382b' };
const LEAVES = ['#5d8a45', '#6b9a4c', '#527d40', '#78a556'] as const;

/** An open box along x, its middle at `at`, filled with soil to just below the rim. Gives the height of the soil. */
function trough(s: Shaper, [x, y, z]: V3, [wide, high, deep]: V3, board: number, wood: Paint): number {
  const soil = y + high / 2 - Math.min(0.014, high * 0.2);
  s.level(2, () => {
    for (const m of [-1, 1]) {
      s.box([x, y, z + (m * (deep - board)) / 2], [wide, high, board], wood);
      s.box([x + (m * (wide - board)) / 2, y, z], [board, high, deep - board * 2], wood);
    }
    const bottom = y - high / 2 + 0.004;
    s.box([x, (soil + bottom) / 2, z], [wide - board * 2, soil - bottom, deep - board * 2], SOIL);
  });
  return soil;
}

interface Bed {
  wide: number; deep: number; tall: number; colors: readonly string[];
  /** how far the front of the box is from its middle, if shoots are to hang down over it */
  front?: number;
}
/** Geraniums, or something like them: a cushion of round leaves that spills over the edges, and heads of blossom
 * held above it. From afar a quarter of the leaves stand in for all. */
function planted(s: Shaper, name: string, [x, y, z]: V3, { wide, deep, tall, colors, front }: Bed): void {
  const d = s.dice(name);
  /** How high the cushion is: lower at the edges and the ends, and uneven along it. */
  const [slow, late] = [d.between(24, 32), d.next() * TAU];
  const top = (across: number, along: number): number =>
    tall * (1 - 0.6 * across * across) * (1 - 0.5 * along ** 6) * (0.84 + 0.16 * Math.sin(along * wide * slow + late));
  const leaf = (at: V3, size: number, normal: V3, shade: number, k: number): void =>
    s.leaf(at, size, normal, 'round', {
      color: d.pick(LEAVES), shade: shade * d.between(0.92, 1.08), level: k % 4 ? 3 : 2, far: 1.7, sway: 0.4, year: 'summer',
    }, d.next() * TAU);
  const many = Math.round((wide * deep) / 0.00026);
  for (let k = 0; k < many; k++) {
    const along = mix(-1, 1, (k + d.next()) / many);
    const across = d.between(-1.08, 1.08);
    const up = d.between(0.1, 1) ** 0.6;
    leaf([x + (along * wide) / 2, y + top(Math.min(1, Math.abs(across)), along) * up, z + (across * deep) / 2],
      d.between(0.017, 0.025), [along * 0.2, 0.9, across * 0.35], mix(0.55, 1.08, up), k);
  }
  const trails = front ? Math.round(wide / 0.11) : 0;
  for (let k = 0; k < trails; k++) { // here and there a shoot hangs down over the front
    const from = mix(-0.92, 0.92, (k + d.between(0.1, 0.9)) / trails);
    const long = d.between(0.02, 0.05);
    for (let j = 0; j < 7; j++) {
      const t = j / 6;
      leaf([x + (from * wide) / 2 + d.between(-0.012, 0.012) * (1.3 - t), y + 0.022 - long * t * t, z + (front ?? 0) + 0.014 * Math.sqrt(t)],
        mix(0.018, 0.011, t), [0, 0.8, 0.5], mix(1, 0.86, t), j);
    }
  }
  const heads = Math.max(3, Math.round((wide * (deep + 0.05)) / 0.0026));
  for (let k = 0; k < heads; k++) {
    const along = mix(-0.95, 0.95, (k + d.between(0.15, 0.85)) / heads);
    const across = [0.75, -0.55, 0.15][k % 3] + d.between(-0.2, 0.2);
    const color = d.pick(colors);
    const middle: V3 = [x + (along * wide) / 2, y + top(Math.abs(across), along) + d.between(0.004, 0.022), z + (across * deep) / 2];
    s.level(2, () => s.tube([middle[0], y - 0.004, middle[2]], middle, 0.0018, 0.0014, { color: '#6b8f4a' }, 3, false)); // its stalk
    for (let j = 0; j < 4; j++) { // a head is round: one card is there from afar, and three fill it out
      const a = (j / 3) * TAU + along;
      const out = j ? 0.009 : 0;
      s.leaf([middle[0] + Math.sin(a) * out, middle[1] + (j ? -0.004 : 0.004), middle[2] + Math.cos(a) * out],
        j ? d.between(0.011, 0.015) : d.between(0.015, 0.02), [0, 0.9, 0.3], 'blossom',
        { color, shade: j ? d.between(0.78, 0.95) : 1.05, level: j ? 3 : 2, far: 1.5, sway: 0.4, year: 'summer' }, d.next() * TAU);
    }
  }
}

/** A box under a window or on a rail, facing +z. If `wall` is given, the wall is that far behind its middle, and
 * two iron brackets hold the box up from there. */
export function flowerBox(s: Shaper, [x, y, z]: V3, wide: number, colors: readonly string[], wall = 0): void {
  if (wall) {
    s.level(2, () => {
      for (const m of [-0.32, 0.32]) {
        s.box([x + m * wide, y - 0.039, z + (0.035 - wall) / 2], [0.014, 0.01, 0.035 + wall], IRON);
        s.box([x + m * wide, y - 0.07, z - wall + 0.004], [0.014, 0.07, 0.01], IRON);
      }
    });
  }
  const soil = trough(s, [x, y, z], [wide, 0.07, 0.08], 0.009, WOOD);
  planted(s, `box${x},${y}`, [x, soil, z], { wide: wide - 0.02, deep: 0.066, tall: 0.05, colors, front: 0.04 });
}

/** A long trough that stands on the ground along z, its foot at `at`: low boards between four posts, on short feet. */
export function planter(s: Shaper, at: V3, long: number, colors: readonly string[]): void {
  const wood: Paint = { color: '#8d6a48', kind: 'boards' };
  const [high, deep, foot] = [0.115, 0.18, 0.018];
  s.frame(stand(...at, Math.PI / 2), () => {
    const soil = trough(s, [0, foot + high / 2, 0], [long, high, deep], 0.014, wood);
    s.level(2, () => {
      const post: Paint = { ...wood, color: '#76593d' };
      for (const mx of [-1, 1]) {
        for (const mz of [-1, 1]) {
          s.box([mx * (long / 2 - 0.008), (foot + high) / 2 + 0.005, mz * (deep / 2 - 0.004)], [0.032, foot + high + 0.01, 0.032], post);
        }
      }
    });
    s.level(3, () => { // a rail along the top of each side, and the gap between its two boards
      for (const m of [-1, 1]) {
        s.box([0, foot + high - 0.006, m * (deep / 2 + 0.002)], [long - 0.05, 0.014, 0.022], { ...wood, color: '#9b7c5e' });
        s.box([0, foot + high * 0.46, m * (deep / 2)], [long - 0.05, 0.004, 0.002], { color: '#4d3826' });
      }
    });
    planted(s, 'planter', [0, soil, 0], { wide: long - 0.05, deep: deep - 0.045, tall: 0.075, colors });
  });
}
