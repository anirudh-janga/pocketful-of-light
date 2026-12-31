import { Shaper } from '../core/shape.ts';
import type { Level, Paint, Ring, Shape } from '../core/shape.ts';
import { cross, minus, stand, times, unit } from '../lib/matrix.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { mix } from '../lib/numbers.ts';
import { hinge } from '../abilities/legs.ts';
// What animals are drawn with: fur, a skin over a row of ovals, and the large dark eyes with
// a light in them that make them look kind. Only what an animal has to itself is in its own file.
export const make = (seed: number, level: Level, draw: (s: Shaper) => void): Shape => {
  const s = new Shaper(seed, level);
  draw(s);
  return s.done();
};
export const ring = (z: number, y: number, wide: number, high: number): Ring => ({ at: [0, y, z], wide, high });
export const fur = (color: string): Paint => ({ color, kind: 'fur' });

/** More ovals between the ones given, along a smooth line, so that a body has no corners. */
export function flow(rings: readonly Ring[], more = 2): Ring[] {
  const at = (i: number): Ring => rings[Math.max(0, Math.min(rings.length - 1, i))];
  const soft = (i: number, t: number, of: (r: Ring) => number): number => {
    const [a, b, c, d] = [of(at(i - 1)), of(at(i)), of(at(i + 1)), of(at(i + 2))];
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  };
  return Array.from({ length: (rings.length - 1) * more + 1 }, (_, k) => {
    const [i, t] = [Math.floor(k / more), (k % more) / more];
    return ring(soft(i, t, (r) => r.at[2]), soft(i, t, (r) => r.at[1]), soft(i, t, (r) => r.wide), soft(i, t, (r) => r.high));
  });
}

const DARK: Paint = { color: '#2a1d1a', kind: 'metal' };
const SHINE: Paint = { color: '#ffffff', kind: 'lamp' };

/** Where the eyes are in the head: how far to each side, up and forward, how far round to the side they look, and how large.
 * `from` is the roughest level that has them: 1 for somebody so small that it is always drawn roughly. */
export interface Eyes { x: number; y: number; z: number; turn: number; r: number; from?: Level }

/** Both eyes, to draw with the head. */
export function eyes(s: Shaper, { x, y, z, turn, r, from = 2 }: Eyes): void {
  s.level(from, () => {
    for (const m of [-1, 1]) {
      s.frame(stand(m * x, y, z, m * turn), () => {
        s.ball([0, 0, 0], [r * 0.9, r, r], DARK, 12, 8);
        s.ball([-m * r * 0.23, r * 0.45, r * 0.7], [r * 0.28, r * 0.31, r * 0.16], SHINE, 8, 5);
        s.ball([m * r * 0.29, -r * 0.35, r * 0.82], [r * 0.14, r * 0.15, r * 0.1], SHINE, 6, 4);
      });
    }
  });
}

/** One eyelid, half a ball that turns down over the eye, with a line of lashes along its edge. */
export function lid(s: Shaper, { r, from = 2 }: Eyes, skin: Paint): void {
  const over = r * 1.14;
  const at = (a: number, b: number): V3 => [Math.sin(a) * Math.cos(b) * over * 0.93, Math.sin(b) * over, Math.cos(a) * Math.cos(b) * over];
  const [across, rows] = [8, 6];
  const quarter = Math.PI / 2;
  s.level(from, () => {
    for (let k = 0; k < across; k++) {
      for (let l = 0; l < rows; l++) {
        const [a, b] = [k, k + 1].map((i) => -quarter + (i / across) * Math.PI);
        const [c, d] = [l, l + 1].map((j) => -quarter + (j / rows) * Math.PI);
        const four = [at(a, c), at(b, c), at(b, d), at(a, d)];
        const use = l === 0 ? [four[0], four[2], four[3]] : l === rows - 1 ? four.slice(0, 3) : four;
        s.face(use, skin, [0, 0, 0], use);
      }
    }
  });
  s.level(from === 1 ? 2 : 3, () => {
    const lash = (k: number): V3 => {
      const [x, y, z] = at((k / 4) * 1.1, -0.42 + (k / 4) ** 2 * 0.42);
      return [x * 1.02, y * 1.02, z * 1.02];
    };
    for (let k = -4; k < 4; k++) s.tube(lash(k), lash(k + 1), r * 0.077, r * 0.077, { color: '#4a332b' }, 4, false);
  });
}

/** Where both lids are, from how far they are shut: 0 open, and tucked away inside the head, 1 shut. */
export const lids = (head: Mat4, { x, y, z, turn }: Eyes, shut: number): Mat4[] =>
  [-1, 1].map((m) => times(head, hinge(m * x, y, z, mix(-2.95, 0, shut), m * turn)));

/** Eyes shut for a moment every few seconds: 0 open, 1 shut. */
export function blink(t: number): number {
  const into = t % 4.7;
  return into < 0.26 ? Math.sin((into / 0.26) * Math.PI) : 0;
}

/** Lays a limb that is drawn hanging down from one point to another, and makes it reach. */
export function limb(a: V3, b: V3, long: number): Mat4 {
  const y = minus(a, b);
  const x = unit(cross(y, [0, 0, 1]));
  const z = unit(cross(x, y));
  return [...x, 0, y[0] / long, y[1] / long, y[2] / long, 0, ...z, 0, ...a, 1];
}
/** A point part of the way from one to another. */
export const lerp = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
