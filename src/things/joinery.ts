import { stand } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { mix } from '../lib/numbers.ts';
import type { Paint, Shaper } from '../core/shape.ts';
// The parts that buildings share: gabled roofs, windows, doors. Each gains detail by itself.
// Everything is in units (3 m), facing +z.

export interface Roof {
  /** the outside of the walls */
  wide: number;
  long: number;
  eaves: number;
  ridge: number;
  /** how far it hangs over, at the sides and at the gables */
  side: number;
  gable: number;
  tiles: Paint;
  wood: Paint;
}

/** A gabled roof, its ridge along z. */
export function roof(s: Shaper, r: Roof): void {
  const slope = (r.ridge - r.eaves) / (r.wide / 2);
  const [out, low] = [r.wide / 2 + r.side, r.eaves - slope * r.side];
  const [front, back, thick] = [r.long / 2 + r.gable, -r.long / 2 - r.gable, 0.06];
  for (const m of [-1, 1]) {
    const edge = [[0, r.ridge], [0, r.ridge + thick], [m * out, low + thick], [m * out, low]] as const;
    s.slab(m < 0 ? edge : [...edge].reverse(), back, front, r.tiles);
    s.level(3, () => tiles(s, r, m, out, low, slope, front, back, thick));
    s.level(2, () => { // the boards along the gable edges
      for (const z of [front, back]) {
        const a: V3 = [0, r.ridge + 0.01, z];
        const b: V3 = [m * out, low + 0.01, z];
        const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z];
        const long = Math.hypot(a[0] - b[0], a[1] - b[1]);
        s.frame(stand(...mid, 0, 1, 0, -m * Math.atan(slope)), () => s.box([0, 0, 0], [long, 0.075, 0.035], r.wood));
      }
    });
  }
  s.level(2, () => s.tube([0, r.ridge + thick, back], [0, r.ridge + thick, front], 0.035, 0.035, r.tiles, 6));
  s.level(3, () => { // rafter ends under the eaves
    const n = Math.round((front - back) / 0.3);
    for (const m of [-1, 1]) {
      for (let k = 0; k <= n; k++) {
        const z = mix(back + 0.06, front - 0.06, k / n);
        const x = m * (r.wide / 2 + r.side * 0.5);
        s.frame(stand(x, r.eaves - slope * r.side * 0.5 - 0.035, z, 0, 1, 0, -m * Math.atan(slope)), () =>
          s.box([0, 0, 0], [r.side * 1.1, 0.05, 0.04], r.wood));
      }
    }
  });
}

/** Shingles laid in rows from the eaves up, each row over half of the one below. */
function tiles(s: Shaper, r: Roof, m: number, out: number, low: number, slope: number, front: number, back: number, thick: number): void {
  const roll = s.dice(`tiles${m}`);
  const long = Math.hypot(out, out * slope);
  const rows = Math.round(long / 0.115);
  const across = Math.round((front - back) / 0.105);
  const lean = Math.atan(slope);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < across; i++) {
      const t = (j + 0.5) / rows;
      const z = back + ((i + 0.5 + (j % 2) * 0.35) / (across + 0.4)) * (front - back);
      const shade = roll.between(-1, 1);
      const [x, y] = [m * mix(out, 0, t), mix(low, r.ridge, t) + thick];
      const paint: Paint = { color: tint(r.tiles.color, shade * 0.16), kind: 'boards' };
      s.frame(stand(x, y + 0.012, z, 0, 1, roll.between(-0.03, 0.03), -m * (lean - 0.1)), () =>
        s.box([0, 0, 0], [long / rows * 1.35, 0.016, 0.098 + roll.between(-0.012, 0.004)], paint));
    }
  }
}

/** Lighter (above 0) or darker (below 0). */
export function tint(hex: string, by: number): string {
  const n = parseInt(hex.slice(1), 16);
  const part = (shift: number): number => {
    const v = (n >> shift) & 255;
    return Math.round(by > 0 ? v + (255 - v) * by : v * (1 + by));
  };
  return `#${((part(16) << 16) | (part(8) << 8) | part(0)).toString(16).padStart(6, '0')}`;
}

export interface WindowLook { frame: Paint; shutters?: Paint; flowers?: readonly string[] }
const GLASS: Paint = { color: '#7fa6b8', kind: 'glass' };

/** A window on a wall that faces +z, its middle at `at`. */
export function window(s: Shaper, at: V3, wide: number, high: number, look: WindowLook): void {
  const [x, y, z] = at;
  s.level(2, () => {
    s.box([x, y, z], [wide, high, 0.02], GLASS);
    for (const m of [-1, 1]) {
      s.box([x + (m * (wide + 0.03)) / 2, y, z + 0.01], [0.035, high + 0.06, 0.045], look.frame);
      s.box([x, y + (m * (high + 0.03)) / 2, z + 0.01], [wide + 0.06, 0.035, 0.045], look.frame);
      if (look.shutters) s.box([x + m * (wide / 2 + wide * 0.27 + 0.03), y, z + 0.012], [wide * 0.5, high + 0.02, 0.022], look.shutters);
    }
  });
  s.level(3, () => {
    s.box([x, y, z + 0.014], [0.018, high, 0.02], look.frame);
    for (const t of [-0.17, 0.17]) s.box([x, y + high * t, z + 0.013], [wide, 0.013, 0.018], look.frame);
    s.box([x, y - high / 2 - 0.045, z + 0.035], [wide + 0.12, 0.025, 0.09], look.frame);
    if (!look.shutters) return;
    const dark: Paint = { ...look.shutters, color: tint(look.shutters.color, -0.22) };
    for (const m of [-1, 1]) {
      const sx = x + m * (wide / 2 + wide * 0.27 + 0.03);
      for (let k = 0; k < 7; k++) s.box([sx, y + high * (k / 7 - 0.43), z + 0.026], [wide * 0.4, 0.012, 0.012], dark);
      for (const t of [-0.36, 0.36]) s.level(4, () => s.box([x + m * (wide / 2 + 0.035), y + high * t, z + 0.032], [0.05, 0.012, 0.01],
        { color: '#3a3536', kind: 'metal' }));
    }
  });
  if (look.flowers) flowerBox(s, [x, y - high / 2 - 0.05, z + 0.09], wide * 1.1, look.flowers);
}

export function flowerBox(s: Shaper, [x, y, z]: V3, wide: number, colors: readonly string[]): void {
  const roll = s.dice(`box${x},${y}`);
  s.level(2, () => s.box([x, y, z], [wide, 0.07, 0.08], { color: '#7a5133', kind: 'boards' }));
  s.level(2, () => s.box([x, y + 0.055, z], [wide * 0.96, 0.06, 0.09], { color: '#5d8a45', kind: 'leafy' }));
  const n = Math.round(wide / 0.022);
  for (let k = 0; k < n; k++) {
    const at: V3 = [x + (roll.next() - 0.5) * wide, y + roll.between(-0.01, 0.12), z + roll.between(-0.02, 0.075)];
    const green = k % 3 === 0;
    s.leaf(at, roll.between(0.02, 0.034), [0, 0.6, 0.8], green ? 'round' : 'blossom',
      { color: green ? '#6b9a4c' : roll.pick(colors), level: k % 4 ? 3 : 2, far: 1.7, sway: 0.3, year: 'summer' }, roll.next() * 6);
  }
}

/** A boarded door with a step, facing +z, its foot at `at`. */
export function door(s: Shaper, [x, y, z]: V3, wide: number, high: number, paint: Paint, frame: Paint): void {
  s.level(2, () => {
    s.box([x, y + high / 2, z], [wide, high, 0.03], paint);
    for (const m of [-1, 1]) s.box([x + (m * (wide + 0.04)) / 2, y + high / 2, z + 0.008], [0.045, high + 0.04, 0.05], frame);
    s.box([x, y + high + 0.02, z + 0.008], [wide + 0.13, 0.05, 0.05], frame);
    s.box([x, y - 0.03, z + 0.13], [wide + 0.2, 0.08, 0.26], { color: '#a9a49a', kind: 'rock' });
  });
  s.level(3, () => {
    const dark: Paint = { ...paint, color: tint(paint.color, -0.25) };
    for (const t of [0.2, 0.8]) s.box([x, y + high * t, z + 0.018], [wide * 0.9, 0.04, 0.016], dark);
    s.ball([x + wide * 0.36, y + high * 0.47, z + 0.04], [0.014, 0.014, 0.014], { color: '#c9a050', kind: 'metal' }, 8, 5);
    s.box([x, y + high * 0.8, z + 0.014], [wide * 0.4, high * 0.18, 0.012], GLASS);
  });
  s.level(4, () => {
    for (const t of [0.2, 0.8]) {
      for (let k = -2; k <= 2; k++) s.ball([x + k * wide * 0.18, y + high * t, z + 0.028], [0.006, 0.006, 0.004], { color: '#2f2b2c', kind: 'metal' }, 6, 4);
    }
  });
}
