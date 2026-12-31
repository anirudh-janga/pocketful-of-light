import type { Pose, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Level, Paint, Ring, Shape } from '../core/shape.ts';
import { apply, times } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { clamp, hills, mix } from '../lib/numbers.ts';
import { hinge, limbs, onFoot } from '../abilities/legs.ts';
import type { Leg } from '../abilities/legs.ts';
import { onGround, roam, settle } from '../abilities/roam.ts';
import type { Habits } from '../abilities/roam.ts';
import { holds, sag, square, tread } from '../abilities/steps.ts';
import type { Gait, Walking } from '../abilities/steps.ts';
import { about } from '../abilities/year.ts';
// The mountain hare, in its winter coat: white all over but for the tips of its ears. It is
// the one that comes out when the cattle have gone in. 45 to 65 cm long.
const make = (seed: number, level: Level, draw: (s: Shaper) => void): Shape => {
  const s = new Shaper(seed, level);
  draw(s);
  return s.done();
};
const ring = (z: number, y: number, wide: number, high: number): Ring => ({ at: [0, y, z], wide, high });
const fur = (color: string): Paint => ({ color, kind: 'fur' });
const [WHITE, CREAM, SHADE, BLACK] = ['#f4f1ea', '#e6ded0', '#d9d2c6', '#2c2626'];
const EYE: Paint = { color: '#3a2417', kind: 'metal' };

const FORE: readonly Leg[] = [-1, 1].map((m) => ({ x: m * 0.017, hip: 0.05, z: 0.048, upper: 0.036, lower: 0.036, hind: false, beat: 0 }));
const HIND: readonly Leg[] = [-1, 1].map((m) => ({ x: m * 0.027, hip: 0.046, z: -0.048, upper: 0.03, lower: 0.034, hind: false, beat: 0 }));
const PAW = 0.0045;
const HEEL = 0.0115; // how high its ankle is when the foot lies flat
const HARE: Habits = { nimble: 1.3, round: 0.3, pace: 0.42, range: 5, shy: 2.4, pastimes: [['look', 5], ['graze', 8], ['sit', 9]] };
const LEAP = 0.3; // units to a hop, near enough a metre
const GAIT: Gait = { legs: [...FORE, ...HIND], stride: LEAP, lift: 0.05, down: 0.35, reach: 0.12, quick: 2 };
const HIP = 0.012; // its hind feet stand this far behind its hips

/** One hop: how high it is, how far it leans, and how far its legs are flung out. Zero when it is still. */
export function hop(gone: number, going: number): { up: number; tip: number; reach: number } {
  const t = (((gone / LEAP) % 1) + 1) % 1;
  const air = clamp((t - 0.35) / 0.65); // it gathers itself for a third of the way, and flies the rest
  const turn = t < 0.35 ? Math.cos((t / 0.35) * Math.PI) : -Math.cos(air * Math.PI); // nose down as it lands, up as it leaves
  return { up: Math.sin(air * Math.PI) * 0.045 * going, tip: turn * 0.1 * going, reach: Math.sin(air * Math.PI) * going };
}

export const hare: Thing<Walking> = {
  id: 'hare', name: 'Mountain hare', group: 'Animals', variants: 1, size: { long: 0.55, high: 0.32 },
  acts: [['', 'Out in the snow'], ['walk', 'Hop'], ['graze', 'Nibble'], ['sit', 'Sit up'], ['look', 'Look about'], ['watch', 'Notice you']],
  about: (_look, year) => about(year, 3, 3), // the rest of the year it is brown, high up and hard to see
  recipe(_look, seed, level) {
    return {
      body: make(seed, level, (s) => {
        s.skin([ring(-0.088, 0.05, 0.008, 0.01), ring(-0.078, 0.052, 0.03, 0.034), ring(-0.05, 0.058, 0.041, 0.045), ring(-0.01, 0.06, 0.039, 0.043),
          ring(0.03, 0.06, 0.033, 0.036), ring(0.058, 0.064, 0.025, 0.029), ring(0.072, 0.07, 0.011, 0.014)],
          (_t, round) => fur(Math.cos(round) < -0.6 ? CREAM : WHITE), 16);
        s.ball([0, 0.062, -0.093], [0.014, 0.015, 0.013], fur(WHITE), 10, 7);
        const d = s.dice('fur');
        s.level(4, () => {
          for (let k = 0; k < 110; k++) {
            const [a, z] = [d.between(-1.7, 1.7), d.between(-0.045, 0.05)];
            const on = (at: number): V3 => {
              const t = clamp((at + 0.05) / 0.08);
              return [Math.sin(a) * mix(0.0405, 0.0325, t), 0.0585 + Math.cos(a) * mix(0.0445, 0.0355, t), at];
            };
            const [from, to] = [on(z), on(z - 0.01)];
            s.tube(from, [to[0] * 1.03, to[1] + Math.cos(a) * 0.001, to[2]], 0.0015, 0, fur(d.chance(0.5) ? WHITE : CREAM), 3, false);
          }
        });
      }),
      head: make(seed, level, (s) => {
        s.skin([ring(-0.0275, -0.001, 0.003, 0.003), ring(-0.024, 0, 0.013, 0.014), ring(-0.006, 0.004, 0.0245, 0.024), ring(0.014, 0.003, 0.0225, 0.021),
          ring(0.03, -0.003, 0.015, 0.014),
          ring(0.038, -0.004, 0.006, 0.007)], fur(WHITE), 14);
        s.ball([0, -0.0005, 0.0385], [0.0045, 0.0032, 0.003], fur('#c99a94'), 8, 5);
        s.level(2, () => {
          for (const m of [-1, 1]) {
            s.ball([m * 0.0205, 0.0085, 0.013], [0.0035, 0.0056, 0.0056], EYE, 10, 7);
            s.level(4, () => s.ball([m * 0.0234, 0.0108, 0.0148], [0.0011, 0.0014, 0.0014], { color: '#ffffff', kind: 'lamp' }, 6, 4));
            s.ball([m * 0.008, -0.0075, 0.031], [0.0085, 0.0065, 0.0085], fur(WHITE), 9, 6); // cheeks
          }
        });
        s.level(4, () => { // whiskers
          for (const m of [-1, 1]) {
            for (let k = 0; k < 4; k++) {
              s.tube([m * 0.009, -0.005, 0.034], [m * 0.034, -0.01 + k * 0.005, 0.031], 0.0004, 0.0002, { color: '#8d8580' }, 3);
            }
          }
        });
      }),
      ear: make(seed, level, (s) => {
        s.ball([0, 0.028, 0], [0.0095, 0.03, 0.0055], fur(WHITE), 10, 9);
        s.ball([0, 0.0525, 0], [0.0062, 0.0085, 0.0047], fur(BLACK), 9, 7);
        s.level(3, () => s.ball([0, 0.026, 0.0035], [0.0062, 0.022, 0.0034], fur('#e3c3b8'), 8, 7));
      }),
      upper: make(seed, level, (s) => s.ball([0, -0.015, 0], [0.0105, 0.026, 0.0125], fur(WHITE), 10, 7)),
      lower: make(seed, level, (s) => {
        s.ball([0, 0, 0], [0.0074, 0.0074, 0.0074], fur(WHITE), 8, 6);
        s.tube([0, 0, 0], [0, -0.033, 0], 0.0072, 0.0052, fur(WHITE), 8);
      }),
      paw: make(seed, level, (s) => s.ball([0, 0, 0.005], [0.0078, 0.0045, 0.0115], fur(CREAM), 8, 5)),
      haunch: make(seed, level, (s) => s.ball([0, -0.001, 0.004], [0.017, 0.028, 0.034], fur(WHITE), 12, 8)),
      shank: make(seed, level, (s) => {
        s.ball([0, 0, 0], [0.0105, 0.0105, 0.0105], fur(WHITE), 9, 7);
        s.tube([0, 0, 0], [0, -0.034, 0], 0.0105, 0.0065, fur(WHITE), 9);
        s.ball([0, -0.034, 0], [0.0068, 0.0068, 0.0068], fur(WHITE), 8, 6);
      }),
      foot: make(seed, level, (s) => { // long, and broad as a snowshoe
        s.ball([0, -0.005, 0.024], [0.0115, 0.0065, 0.033], fur(CREAM), 10, 6);
        s.level(3, () => { for (const x of [-0.006, 0, 0.006]) s.ball([x, -0.004, 0.054], [0.0034, 0.0042, 0.005], fur(SHADE), 6, 4); });
      }),
    };
  },
  start: (seed, at) => square(settle(seed, at, 'look'), GAIT),
  step: (s, senses, dt) => tread(s, roam(s, HARE, senses, dt), GAIT, senses, dt),
  where: (s, senses) => onGround(s, HARE, senses, 0.06),
  pose(s, senses): Pose {
    const to = holds(onGround(s, HARE, senses, 0.06), s.feet);
    const t = senses.time + s.seed;
    const { up, tip, reach } = hop(s.gone, s.going);
    const rise = Math.max(s.seated * 0.2, s.alert * 0.14) * (1 - s.going); // it sits up to look, as far as its forelegs reach
    // it tips about its hind feet when it sits up, and about its middle when it leaps
    const body = times(hinge(0, 0.017 + up - sag(FORE, to, PAW, GAIT, s.going), -0.05, tip - rise), hinge(0, -0.012, 0.05, 0));
    const still = 1 - s.going;
    const nibble = Math.sin(t * 9) * 0.03 * s.down * still;
    const neck = times(body, hinge(0, mix(0.094, 0.058, s.down), mix(0.073, 0.092, s.down), 0));
    const head = times(neck, hinge(0, 0, 0, rise * 0.8 + s.down * 0.55 - tip * 0.6 + nibble, Math.sin(t * 0.5) * 0.6 * still * (1 - s.down) * (1 - s.alert)));
    const back = mix(0.35, 0.95, s.going * 0.8 + s.down * 0.4) * (1 - s.alert * 0.7);
    const ears = [-1, 1].map((m) => times(head, hinge(m * 0.0105, 0.018, -0.008, -back + Math.sin(t * 0.9 + m) * 0.08 * still, 0, -m * 0.16)));
    // every leg begins at the body and ends where its foot is
    const fore = limbs(FORE.map((leg, k) => onFoot(leg, apply(body, [leg.x, leg.hip, leg.z]), to[k], PAW, 0.5)));
    const hind = limbs(HIND.map((leg, k) => onFoot(leg, apply(body, [leg.x, leg.hip, leg.z + HIP]), to[k + 2], HEEL, 0.5)));
    const haunch = HIND.map((leg) => times(body, hinge(leg.x, leg.hip - 0.002, leg.z + HIP, reach * 0.35)));
    return { body: [body], head: [head], ear: ears, haunch, upper: fore.upper, lower: fore.lower, paw: fore.foot, shank: hind.lower, foot: hind.foot };
  },
  joins: {
    animals(site) {
      const d = site.dice('forms');
      const { land } = site;
      for (let k = 0, got = 0; k < 1500 && got < 14; k++) {
        const [x, z] = [d.between(-105, 105), d.between(-95, 95)];
        const edge = hills(x / 30 + 60, z / 30, 3); // where the wood begins, as for the fox
        if (edge < 0.4 || edge > 0.56 || !site.open(x, z, 2) || land.slope(x, z) > 0.4 || !site.free(x, z, 0.6)) continue;
        site.take(x, z, 4);
        for (let j = 0; j < (got % 3 ? 1 : 2); j++) {
          site.put({ x: x + j * 0.9, z: z + j * 0.5, index: got, seed: k * 2 + j + 1 });
          got++;
        }
      }
    },
  },
};
