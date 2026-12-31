import { Shaper } from '../core/shape.ts';
import type { Level, Paint, Shape } from '../core/shape.ts';
import type { Pose } from '../core/thing.ts';
import { stand, times } from '../lib/matrix.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
import { handsAt } from './clock.ts';
// The one old clock of the chapel, after the ones in references/buildings/clock-1 and clock-2: a ring of stone with moss at its
// foot, a dial of milky glass gone yellow with a candle behind it at night, Roman numerals of iron that reach from ring to
// ring and point to the middle, four written IIII, a faded painted sun, and hands of blackened iron, a spade and a long blade.
const R = 0.385; // the dial, about 2.3 m across
const TURNED: Paint = { color: '#8a6a3c', kind: 'metal' };
const WORN: Paint = { color: '#b8924e', kind: 'metal' };
const STONE = '#c3b599';
const MOSS = '#8f8f68';
const GLASS: Paint = { color: '#ead8ac', kind: 'lamp' };
const EDGE: Paint = { color: '#cfb27a', kind: 'lamp' };
const INK: Paint = { color: '#3b2a20' };
const IRON: Paint = { color: '#29262b' };
// how far each part stands off the wall, so that none lies in another
const [BACK, FACE, SUN, FIGURES, HOURS, MINUTES] = [0.014, 0.03, 0.037, 0.043, 0.055, 0.067];

const NUMERALS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'] as const;
const WIDE = { I: 0.025, V: 0.052, X: 0.052 } as const;
const [TALL, BROAD, FINE] = [0.1, 0.0115, 0.0055];

const round = (t: number, r: number, z: number): V3 => [Math.sin(t) * r, Math.cos(t) * r, z];

/** One stroke of a letter, from its foot at `a` to its head at `b`. */
function stroke(s: Shaper, a: number, b: number, thick: number): void {
  const h = TALL / 2;
  s.slab([[a - thick / 2, -h], [a + thick / 2, -h], [b + thick / 2, h], [b - thick / 2, h]], FACE, FIGURES, INK);
}

function letter(s: Shaper, which: keyof typeof WIDE, x: number): void {
  const half = WIDE[which] * 0.36;
  if (which === 'I') stroke(s, x, x, BROAD);
  if (which === 'V') {
    stroke(s, x, x - half, BROAD);
    stroke(s, x, x + half, FINE); // a pen makes one side broad and the other fine
  }
  if (which === 'X') {
    stroke(s, x + half, x - half, BROAD);
    stroke(s, x - half, x + half, FINE);
  }
}

function numerals(s: Shaper): void {
  NUMERALS.forEach((word, k) => {
    const a = (k / 12) * TAU;
    const long = [...word].reduce((sum, c) => sum + WIDE[c as keyof typeof WIDE], 0);
    s.frame(stand(...round(a, R * 0.77, 0), 0, 1, 0, -a), () => {
      let x = -long / 2;
      for (const c of word) {
        const wide = WIDE[c as keyof typeof WIDE];
        letter(s, c as keyof typeof WIDE, x + wide / 2);
        x += wide;
      }
      s.level(3, () => { for (const m of [-1, 1]) s.box([0, (m * TALL) / 2, (FACE + FIGURES) / 2], [long, 0.0045, FIGURES - FACE], INK); });
    });
  });
}

/** One colour part of the way to another: 0 is the first, 1 the second. */
function blend(one: string, other: string, far: number): string {
  const part = (hex: string, k: number): number => parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16);
  return `#${[0, 1, 2].map((k) => Math.round(part(one, k) + (part(other, k) - part(one, k)) * far).toString(16).padStart(2, '0')).join('')}`;
}

/** A round moulding, in short lengths that run a little into each other. */
function ring(s: Shaper, r: number, z: number, thick: number, paint: (k: number) => Paint, many = 36): void {
  for (let k = 0; k < many; k++) s.tube(round(((k - 0.1) / many) * TAU, r, z), round(((k + 1.1) / many) * TAU, r, z), thick, thick, paint(k), 6, false);
}

/** The dial on a wall that faces +z, its middle at `at`. */
export function oldDial(s: Shaper, at: V3): void {
  s.frame(stand(...at), () => {
    s.tube([0, 0, -0.02], [0, 0, BACK], R + 0.05, R + 0.05, TURNED, 36);
    s.tube([0, 0, BACK - 0.005], [0, 0, FACE], R, R, GLASS, 36);
    s.level(2, () => {
      const d = s.dice('moss');
      const damp = Array.from({ length: 48 }, (_, k) => { // rain runs down the ring and stays at its foot
        const low = -Math.cos(((k + 0.5) / 48) * TAU);
        return Math.min(0.85, Math.max(0, low * 0.55 + d.between(-0.05, 0.25)));
      });
      ring(s, R + 0.064, BACK, 0.04, (k) => ({ color: blend(STONE, MOSS, damp[k]), kind: 'stone' }), 48);
      ring(s, R + 0.02, BACK + 0.012, 0.018, () => TURNED);
      ring(s, R + 0.002, FACE, 0.011, () => WORN);
      numerals(s);
      sun(s);
    });
    s.level(3, () => {
      for (const r of [0.985, 0.91, 0.632]) ring(s, R * r - 0.004, FACE, r < 0.7 ? 0.004 : 0.003, () => INK, 48);
      for (let k = 0; k < 60; k++) { // the minutes, between two fine rings
        const a = (k / 60) * TAU;
        const [from, to] = [round(a, R * 0.92, FACE + 0.001), round(a, R * 0.97, FACE + 0.001)];
        s.tube(from, to, k % 5 ? 0.0022 : 0.005, k % 5 ? 0.0022 : 0.005, INK, 4);
      }
      for (let k = 0; k < 8; k++) s.ball(round(((k + 0.5) / 8) * TAU, R + 0.02, BACK + 0.029), [0.007, 0.007, 0.005], WORN, 8, 5); // rivets
    });
    s.level(4, () => cracks(s));
  });
}

/** A painted sun with a ring round it, its colours long faded. */
function sun(s: Shaper): void {
  const [ochre, blue]: Paint[] = [{ color: '#c08f4a', kind: 'lamp' }, { color: '#8497a0', kind: 'lamp' }];
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU;
    const long = k % 2 ? 0.115 : 0.155;
    s.frame(stand(0, 0, 0, 0, 1, 0, -a), () => s.slab([[-0.017, 0.045], [0.017, 0.045], [0, long]], FACE, SUN, k % 2 ? blue : ochre));
  }
  s.tube([0, 0, FACE], [0, 0, SUN], 0.053, 0.053, ochre, 20);
  s.level(3, () => ring(s, 0.178, FACE, 0.003, () => blue, 40));
}

/** Hairlines in the old glass, each its own way in from the edge, and yellower where the damp got in. */
function cracks(s: Shaper): void {
  const d = s.dice('cracks');
  for (const begin of [0.9, 2.75, 4.5]) {
    let [a, r] = [begin + d.between(-0.1, 0.1), R * 0.99];
    for (let k = 0; k < 7; k++) {
      const [b, q] = [a + d.between(-0.09, 0.12), r - d.between(0.014, 0.03)];
      s.tube(round(a, r, FACE), round(b, q, FACE), 0.0012, 0.001, { color: '#8b7046' }, 4, false);
      [a, r] = [b, q];
    }
    s.tube([...round(begin, R * 0.95, FACE - 0.001)], [...round(begin, R * 0.95, FACE + 0.0008)], 0.014, 0.014, EDGE, 12);
  }
}

/** The hour hand: a tail to balance it, a stem, two curls of iron, and a spade. */
function spade(s: Shaper): void {
  const [z0, z1] = [-0.005, 0.005];
  s.slab([[-0.0105, -0.07], [0.0105, -0.07], [0.0065, 0.15], [-0.0065, 0.15]], z0, z1, IRON);
  const side: [number, number][] = [[0.006, 0.142], [0.024, 0.146], [0.033, 0.16], [0.029, 0.177], [0.014, 0.196]];
  s.slab([...side, [0, 0.225], ...side.map(([x, y]): [number, number] => [-x, y]).reverse()], z0, z1, IRON);
  s.level(3, () => {
    for (const m of [-1, 1]) for (let k = 0; k < 7; k++) { // the curls
      const at = (n: number): V3 => {
        const [a, r] = [n * 0.62, 0.0135 - n * 0.0011];
        return [m * (0.0195 - Math.cos(a) * r), 0.122 + Math.sin(a) * r, 0];
      };
      s.tube(at(k), at(k + 1), 0.0034, 0.0032, IRON, 5);
    }
    s.ball([0, -0.07, 0], [0.019, 0.019, 0.006], IRON, 10, 6);
  });
}

/** The minute hand: one long blade, plain, so that it can be read from the lane. */
function blade(s: Shaper): void {
  s.slab([[-0.0125, -0.1], [0.0125, -0.1], [0.0085, 0.02], [0.0035, 0.345], [-0.0035, 0.345], [-0.0085, 0.02]], -0.005, 0.005, IRON);
}

export function oldHands(seed: number, level: Level): Record<'hours' | 'minutes', Shape> {
  const part = (draw: (s: Shaper) => void): Shape => {
    const s = new Shaper(seed, level);
    s.level(2, () => draw(s));
    return s.done();
  };
  return {
    hours: part((s) => spade(s)),
    minutes: part((s) => {
      blade(s);
      s.tube([0, 0, -0.03], [0, 0, 0.011], 0.021, 0.016, WORN, 14); // the pin that holds both
    }),
  };
}

/** The minute that is shown: the works let the hand go once a minute, and it trembles a little as it lands. */
export function minuteAt(hour: number): number {
  const minutes = hour * 60 + 1e-6; // an hour is not always a whole number of minutes to a computer
  const after = (minutes % 1) * 60;
  return Math.floor(minutes) - Math.exp(-after * 5) * Math.cos(after * 16);
}

export function oldHandsPose(at: V3, hour: number): Pose {
  const on = (angle: number, out: number): Mat4[] => [times(stand(at[0], at[1], at[2] + out), stand(0, 0, 0, 0, 1, 0, -angle))];
  return { hours: on(handsAt(hour).hours, HOURS), minutes: on((minuteAt(hour) / 60) * TAU, MINUTES) };
}
