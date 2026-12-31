import { Shaper } from '../core/shape.ts';
import type { Paint, Shape } from '../core/shape.ts';
import type { Level } from '../core/shape.ts';
import type { Pose } from '../core/thing.ts';
import { around, stand, STILL } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { TAU, smooth } from '../lib/numbers.ts';
// A bell in an open belfry, and the rope that rings it. A pull sets the bell swinging from its beam like a pendulum. Its clapper
// lags behind and meets the rim where each swing ends, so it strikes twice in every full swing, softer each time.
// One of 90 cm hangs about 0.7 m from the beam to its middle, so a full swing takes 2π√(0.7 / 9.81) = 1.7 seconds.
export const SWING = TAU * Math.sqrt(0.7 / 9.81); // seconds, there and back
const FIRST = 0.55; // radians: how far one pull sends it
const DIES = 2.1; // seconds over which a swing loses two thirds
const LEAST = 0.17; // radians: with less than this the clapper does not reach the rim
export const REST = 14; // seconds: by then all is still

/** How far the bell leans, in radians, so many seconds after the rope was pulled. */
export const lean = (t: number): number => (t < REST ? FIRST * smooth(0, SWING / 4, t) * Math.exp(-t / DIES) * Math.sin((t / SWING) * TAU) : 0);

/** When the clapper strikes, in seconds after the pull, and how hard, the first being 1. */
export const STRIKES: readonly (readonly [after: number, hard: number])[] = (() => {
  const out: [number, number][] = [];
  const first = Math.abs(lean(SWING / 4));
  for (let t = SWING / 4; Math.abs(lean(t)) > LEAST; t += SWING / 2) out.push([t, (Math.abs(lean(t)) / first) ** 1.6]);
  return out;
})();

/** How far down the rope is drawn, in units: by your hand, and then by the swinging bell. */
export const drawn = (t: number): number => 0.13 * smooth(0, 0.16, t) * smooth(0.75, 0.4, t) + 0.035 * Math.max(0, -lean(t)) / FIRST;

const BRONZE: Paint = { color: '#b98a45', kind: 'metal' };
const DARK: Paint = { color: '#7f5c31', kind: 'metal' };
const OAK: Paint = { color: '#6c4a35', kind: 'boards' };
const IRON: Paint = { color: '#3b4440', kind: 'metal' };

/** Its outline from the crown to the lip: how far down, and how wide, for a bell that is 1 high. */
const OUTLINE = [[0, 0.24], [0.05, 0.36], [0.16, 0.42], [0.45, 0.47], [0.7, 0.56], [0.88, 0.7], [0.97, 0.8], [1, 0.8]] as const;

const part = (seed: number, level: Level, draw: (s: Shaper) => void): Shape => {
  const s = new Shaper(seed, level);
  draw(s);
  return s.done();
};

/** Where the bell hangs from its beam, and where the rope comes out of the wall, with how far it reaches down. */
export interface Hung { beam: V3; long: number; high: number; rope: V3; down: number }

export function bellParts({ beam, long, high, rope, down }: Hung, seed: number, level: Level): Record<'bell' | 'clapper' | 'rope', Shape> {
  const [x, y, z] = beam;
  const [rx, ry, rz] = rope;
  return {
    bell: part(seed, level, (s) => {
      const top = y - 0.05;
      for (let k = 1; k < OUTLINE.length; k++) {
        const [[a, ra], [b, rb]] = [OUTLINE[k - 1], OUTLINE[k]];
        s.tube([x, top - a * high, z], [x, top - b * high, z], ra * high, rb * high, k === 6 ? DARK : BRONZE, 20, k === 1 || k === OUTLINE.length - 1);
      }
      s.tube([x, y, z - long / 2], [x, y, z + long / 2], 0.022, 0.022, IRON, 8);
      s.box([x, y + 0.01, z], [0.07, 0.09, 0.34], OAK);
      s.level(3, () => { for (const m of [-1, 1]) s.box([x, y - 0.02, z + m * 0.07], [0.078, 0.13, 0.02], IRON); });
    }),
    clapper: part(seed, level, (s) => s.level(2, () => {
      s.tube([x, y - 0.05, z], [x, y - 0.05 - high * 0.94, z], 0.008, 0.01, IRON, 6);
      s.ball([x, y - 0.05 - high * 0.98, z], [0.03, 0.034, 0.03], IRON, 10, 7);
    })),
    rope: part(seed, level, (s) => s.level(2, () => {
      const HEMP: Paint = { color: '#d9c59c' };
      const end = ry - down;
      s.tube([rx, ry + 0.12, rz], [rx, end, rz], 0.0095, 0.0095, HEMP, 7);
      for (let k = 0; k < 7; k++) { // the woolly part that is held, in stripes
        const at = end + 0.05 + k * 0.032;
        s.ball([rx, at, rz], [0.0225, 0.021, 0.0225], { color: k % 2 ? '#f4ead6' : '#c4574a', kind: 'fur' }, 10, 6);
      }
      s.ball([rx, end, rz], [0.018, 0.02, 0.018], HEMP, 8, 6); // a knot, so that it cannot slip away
      s.tube([rx, end - 0.012, rz], [rx, end - 0.06, rz], 0.012, 0.018, HEMP, 7);
    })),
  };
}

export function bellPose({ beam, rope: [rx, ry, rz] }: Hung, pulled: number): Pose {
  const by = lean(pulled);
  const away = pulled < REST ? 0.02 * smooth(0.5, 1.2, pulled) * Math.exp(-pulled / 3) * Math.sin(pulled * 3.1) : 0;
  return {
    bell: [around(stand(0, 0, 0, 0, 1, 0, by), beam)],
    clapper: [around(stand(0, 0, 0, 0, 1, 0, -by * 0.2), beam)],
    rope: pulled < REST ? [around(stand(0, -drawn(pulled), 0, 0, 1, 0, away), [rx, ry, rz])] : [STILL],
  };
}
