import type { Pose, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Level, Paint, Ring, Shape } from '../core/shape.ts';
import { stand, times } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { TAU, mix, smooth } from '../lib/numbers.ts';
import { fold, fourLegs, hinge } from '../abilities/legs.ts';
import type { Leg } from '../abilities/legs.ts';
import { onGround, roam, settle } from '../abilities/roam.ts';
import type { Habits, Roaming } from '../abilities/roam.ts';
import { about } from '../abilities/year.ts';
// The Alpine cow, 145 cm at the shoulder, drawn from the photographs in references/wildlife:
// a level back, a deep belly, bony hips, a loose fold under the throat, and ears held out wide.
const make = (seed: number, level: Level, draw: (s: Shaper) => void): Shape => {
  const s = new Shaper(seed, level);
  draw(s);
  return s.done();
};
const ring = (z: number, y: number, wide: number, high: number): Ring => ({ at: [0, y, z], wide, high });
const fur = (color: string): Paint => ({ color, kind: 'fur' });
const EYE: Paint = { color: '#1f1a1a', kind: 'metal' };

/** More ovals between the ones given, along a smooth line, so that a body has no corners. */
function flow(rings: readonly Ring[], more = 2): Ring[] {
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

const COW_LEGS: readonly Leg[] = [
  { x: 0.1, hip: 0.27, z: 0.27, upper: 0.14, lower: 0.135, hind: false, beat: 0.25 },
  { x: -0.1, hip: 0.27, z: 0.27, upper: 0.14, lower: 0.135, hind: false, beat: 0.75 },
  { x: 0.1, hip: 0.27, z: -0.29, upper: 0.14, lower: 0.135, hind: true, beat: 0 },
  { x: -0.1, hip: 0.27, z: -0.29, upper: 0.14, lower: 0.135, hind: true, beat: 0.5 },
];
const COW: Habits = { pace: 0.2, range: 4.5, shy: 2.2, pastimes: [['graze', 16], ['graze', 24], ['look', 6]] };
interface Coat {
  name: string; coat: string; leg: string; sock: string; ear: string; inner: string; tuft: string; nose: string; round: string
  /** the colour of its patches, if it has any */
  patch?: string;
}
const COWS: readonly Coat[] = [
  { name: 'Brown', coat: '#8a6d53', leg: '#80654e', sock: '#69523f', ear: '#7a5c42', inner: '#d6bf9f', tuft: '#40332b', nose: '#3a3230', round: '#e6d8c2' },
  { name: 'Red and white', coat: '#efe6d6', leg: '#ebe1d0', sock: '#e6dac6', ear: '#7d3a24', inner: '#c98d78',
    tuft: '#f1e9da', nose: '#dba596', round: '#efe6d6',
    patch: '#7b3a26' },
];

/** Where the patches of one cow lie: over each shoulder, on the ribs and on the hip, no two sides alike. */
function patches(s: Shaper): (at: V3) => number {
  const d = s.dice('patches');
  const blots = [-1, 1].flatMap((side) => ([[0.3, 0.13, 0.17], [-0.02, 0.075, 0.12],
      [-0.33, 0.1, 0.13]] as const).map(([z, long, high]) => {
    const size = d.between(0.82, 1.25);
    return { z: z + d.between(-0.035, 0.035), round: side * d.between(0.85, 1.35), long: long * size * d.between(0.85, 1.2), high: high * size };
  }));
  return ([x, y, z]) => {
    const round = Math.atan2(x, y - 0.36); // 0 along the back, a quarter turn at the middle of each side
    return Math.max(...blots.map((b) => (1 - Math.hypot((z - b.z) / b.long, ((round - b.round) * 0.14) / b.high)) * 1.3));
  };
}

/** How a cow holds herself. `low` is how far she has sunk down, with her legs folded under her. */
export function cowPose(t: number, s: Pick<Roaming, 'gone' | 'going' | 'down' | 'alert'>, low = 0): Pose {
  const legs = low ? fold(COW_LEGS, low) : fourLegs(COW_LEGS, s.gone, s.going, 0.36, 0.035);
  const chew = Math.sin(t * 5) * 0.02 * (1 - s.going);
  const nod = Math.sin((s.gone / 0.36) * TAU * 2) * 0.03 * s.going;
  const neck = hinge(0, 0.43 - low, 0.34, mix(-0.35, 1.12, s.down) + nod - s.alert * 0.2, Math.sin(t * 0.3) * 0.3 * (1 - s.down) * (1 - s.going));
  const head = times(neck, hinge(0, 0.02, 0.2, mix(0.5, 0.15, s.down) + chew));
  return {
    body: [stand(0, -low, 0)], neck: [neck], head: [head], bell: [times(neck, stand(0, -0.084, 0.104, 0, 1, -mix(-0.35, 1.12, s.down)))], strap: [neck],
    tail: [hinge(0, 0.47 - low, -0.4, 0.1 - low * 2, 0, Math.sin(t * 1.9) * 0.25 * smooth(0.2, 0.8, Math.sin(t * 0.7)))], ...legs,
  };
}

/** Where the herds graze. Each has its barn close by. */
export const PASTURES = [[-74, 4], [-24, -52], [30, -50], [62, 40], [-12, 62]] as const;

export const cow: Thing<Roaming> = {
  id: 'cow', name: 'Alpine cow', group: 'Animals', looks: COWS.map((c) => c.name), variants: 2, solid: 0.35,
  size: { long: 2.4, high: 1.45 },
  about: (_look, year) => about(year, 0, 2), // cattle spend the winter in the warm of the barn
  acts: [['', 'A day in the meadow'], ['walk', 'Walk'], ['graze', 'Graze'], ['look', 'Chew and look about'], ['watch', 'Notice you']],
  recipe(look, seed, level) {
    const c = COWS[look];
    const pied = (mark: (at: V3) => number): Paint => (c.patch ? { color: c.patch, kind: 'pied', mark } : fur(c.coat));
    return {
      body: make(seed, level, (s) => {
        const coat = pied(patches(s));
        s.skin(flow([ring(-0.41, 0.4, 0.045, 0.055), ring(-0.375, 0.385, 0.11, 0.11),
          ring(-0.27, 0.37, 0.14, 0.135), ring(-0.12, 0.352, 0.156, 0.147),
          ring(0.06, 0.348, 0.158, 0.15), ring(0.2, 0.362, 0.138, 0.146), ring(0.31, 0.378, 0.108, 0.132), ring(0.385, 0.395, 0.06, 0.09)]), coat, 16);
        s.level(2, () => {
          s.ball([0, 0.232, -0.2], [0.068, 0.05, 0.08], { color: '#dfae9b', kind: 'fur' }, 12, 7); // udder
          for (const m of [-1, 1]) {
            s.ball([m * 0.088, 0.345, 0.265], [0.052, 0.125, 0.085], coat, 12, 8); // shoulder
            s.ball([m * 0.092, 0.335, -0.295], [0.056, 0.125, 0.098], coat, 12, 8); // thigh
            s.ball([m * 0.074, 0.458, -0.24], [0.044, 0.03, 0.075], coat, 10, 6); // hip bone
          }
          s.ball([0, 0.312, 0.3], [0.06, 0.075, 0.09], coat, 12, 7); // brisket
        });
        s.level(3, () => {
          for (const m of [-1, 1]) for (const z of [-0.235, -0.17]) {
            s.tube([m * 0.03, 0.2, z], [m * 0.034, 0.165, z], 0.009, 0.006, { color: '#cf9785', kind: 'fur' }, 6);
          }
        });
      }),
      neck: make(seed, level, (s) => {
        // the brown of the shoulder runs up the neck, and the throat stays pale
        const paint = pied(([, y]) => 0.55 + y * 11);
        s.skin(flow([ring(-0.085, -0.03, 0.012, 0.015), ring(-0.06, -0.026, 0.056, 0.066), ring(-0.02, -0.014, 0.071, 0.1),
          ring(0.03, -0.008, 0.068, 0.1), ring(0.11, 0.004, 0.058, 0.078), ring(0.185, 0.012, 0.05, 0.062)]), paint, 12);
        s.level(2, () => s.ball([0, -0.082, 0.0], [0.016, 0.048, 0.085], fur(c.coat), 8, 6)); // the fold under the throat
      }),
      head: make(seed, level, (s) => {
        const face = pied(([, , z]) => (-0.028 - z) * 16); // a white face; the brown stops behind the eyes
        const [round, nose] = [fur(c.round), fur(c.nose)];
        s.skin(flow([ring(-0.055, 0.004, 0.04, 0.044), ring(-0.01, 0.012, 0.061, 0.061), ring(0.045, 0.004, 0.052, 0.055), ring(0.1, -0.014, 0.041, 0.043),
          ring(0.142, -0.024, 0.043, 0.039), ring(0.168, -0.027, 0.036, 0.032), ring(0.183, -0.028, 0.008, 0.007)]),
          (t) => (t > 0.79 ? nose : t > 0.66 ? round : face), 14);
        s.level(2, () => {
          for (const m of [-1, 1]) {
            s.ball([m * 0.051, 0.026, 0.03], [0.009, 0.0125, 0.014], EYE, 10, 7);
            s.frame(stand(m * 0.052, 0.026, -0.022, 0, 1, 0, -m * 0.12), () => { // ears, held out level
              s.ball([m * 0.05, 0, 0], [0.054, 0.015, 0.028], fur(c.ear), 10, 6);
              s.ball([m * 0.052, -0.002, 0.008], [0.042, 0.011, 0.023], fur(c.inner), 8, 5);
            });
            const horn: readonly V3[] = [[m * 0.034, 0.058, -0.024], [m * 0.068, 0.078, -0.018], [m * 0.09, 0.1, 0.002], [m * 0.088, 0.128, 0.016]];
            const thick = [0.0125, 0.0105, 0.0075, 0];
            for (let k = 0; k < 3; k++) s.tube(horn[k], horn[k + 1], thick[k], thick[k + 1], { color: k > 1 ? '#8d7f6b' : '#e3d9c1' }, 8, false);
          }
          s.ball([0, 0.068, -0.02], [0.03, 0.014, 0.024], face, 8, 5); // the tuft between the horns
        });
        s.level(3, () => {
          for (const m of [-1, 1]) {
            s.ball([m * 0.021, -0.018, 0.174], [0.008, 0.006, 0.006], { color: '#4a332d' }, 7, 5);
            s.ball([m * 0.0505, 0.0385, 0.027], [0.0095, 0.0035, 0.012], fur(c.patch ? '#d8ccb8' : c.ear), 8, 4); // eyelid
          }
          s.box([0, -0.047, 0.158], [0.05, 0.0035, 0.03], { color: '#6d4a41' }); // mouth
        });
        s.level(4, () => {
          for (const m of [-1, 1]) s.ball([m * 0.058, 0.031, 0.036], [0.002, 0.003, 0.003], { color: '#ffffff', kind: 'lamp' }, 6, 4);
        });
      }),
      bell: make(seed, level, (s) => s.level(2, () => {
        s.tube([0, -0.004, 0], [0, -0.05, 0], 0.02, 0.031, { color: '#c99b3f', kind: 'metal' }, 12);
        s.level(3, () => s.ball([0, -0.053, 0], [0.008, 0.01, 0.008], { color: '#5d4a2c', kind: 'metal' }, 7, 5));
      })),
      strap: make(seed, level, (s) => s.level(2, () => {
        s.skin([ring(0.091, 0, 0.0635, 0.0865), ring(0.109, 0.003, 0.0615, 0.083)], { color: '#6b3226' }, 16);
      })),
      tail: make(seed, level, (s) => {
        s.tube([0, 0.004, 0.012], [0, -0.05, -0.018], 0.018, 0.013, fur(c.coat), 7);
        s.tube([0, -0.05, -0.018], [0, -0.24, -0.016], 0.013, 0.008, fur(c.coat), 7);
        s.level(2, () => s.ball([0, -0.28, -0.016], [0.019, 0.055, 0.019], fur(c.tuft), 8, 6));
      }),
      upper: make(seed, level, (s) => {
        s.tube([0, 0.05, 0], [0, -0.03, 0], 0.022, 0.042, fur(c.leg), 9);
        s.tube([0, -0.03, 0], [0, -0.14, 0], 0.042, 0.027, fur(c.leg), 9);
        s.level(2, () => s.ball([0, -0.14, 0.002], [0.029, 0.033, 0.03], fur(c.leg), 9, 6)); // knee
      }),
      lower: make(seed, level, (s) => {
        s.tube([0, 0.01, 0], [0, -0.095, 0], 0.024, 0.0165, fur(c.sock), 8);
        s.tube([0, -0.11, 0.002], [0, -0.137, 0.009], 0.02, 0.027, { color: '#3d3431' }, 8);
        s.level(2, () => s.ball([0, -0.099, 0], [0.022, 0.019, 0.023], fur(c.sock), 9, 6));
        s.level(3, () => s.box([0, -0.123, 0.027], [0.0035, 0.024, 0.014], { color: '#2a2422' })); // hooves are split in two
      }),
    };
  },
  start: (seed, at) => settle(seed, at, 'graze'),
  step: (s, senses, dt) => roam(s, COW, senses, dt),
  where: (s, senses) => onGround(s, COW, senses, 0.28),
  pose: (s, senses) => cowPose(senses.time + s.seed, s),
  joins: {
    animals(site) {
      const d = site.dice('herds');
      const { land } = site;
      for (const [hx, hz] of PASTURES) {
        for (let k = 0, got = 0; k < 60 && got < 4; k++) {
          const [x, z] = [hx + d.between(-9, 9), hz + d.between(-7, 7)];
          if (!site.open(x, z, 1.6) || land.slope(x, z) > 0.35 || !site.free(x, z, 0.8)) continue;
          site.take(x, z, 0.6);
          site.put({ x, z, look: got % 2, index: got, seed: k * 13 + Math.round(hx) + 200 });
          got++;
        }
      }
    },
  },
};
