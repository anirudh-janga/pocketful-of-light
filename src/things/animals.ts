import type { Pose, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Level, Paint, Ring, Shape } from '../core/shape.ts';
import { apply, stand, times } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { TAU, hills, mix } from '../lib/numbers.ts';
import { hinge, limbs, onFoot } from '../abilities/legs.ts';
import type { Leg } from '../abilities/legs.ts';
import { onGround, roam, settle } from '../abilities/roam.ts';
import type { Habits } from '../abilities/roam.ts';
import { holds, sag, square, tread } from '../abilities/steps.ts';
import type { Gait, Walking } from '../abilities/steps.ts';
// The wild animals. Each has a skin over a row of ovals, legs of two parts that step, and
// habits. What they can do is shared, in abilities/; only what is their own is here.
const make = (seed: number, level: Level, draw: (s: Shaper) => void): Shape => {
  const s = new Shaper(seed, level);
  draw(s);
  return s.done();
};
const ring = (z: number, y: number, wide: number, high: number): Ring => ({ at: [0, y, z], wide, high });
const fur = (color: string): Paint => ({ color, kind: 'fur' });
const EYE: Paint = { color: '#1f1a1a', kind: 'metal' };

function eyes(s: Shaper, x: number, y: number, z: number, r: number): void {
  s.level(2, () => {
    for (const m of [-1, 1]) {
      s.ball([m * x, y, z], [r * 0.6, r, r], EYE, 10, 7);
      s.level(4, () => s.ball([m * (x + r * 0.5), y + r * 0.35, z + r * 0.4], [r * 0.18, r * 0.24, r * 0.24], { color: '#ffffff', kind: 'lamp' }, 6, 4));
    }
  });
}

// ---- fox: 40 cm at the shoulder, and a tail nearly half as long as the rest
// It trots: the fore foot on one side and the hind foot on the other go together.
const FOX_LEGS: readonly Leg[] = [
  { x: 0.025, hip: 0.085, z: 0.075, upper: 0.044, lower: 0.044, hind: false, beat: 0.5 },
  { x: -0.025, hip: 0.085, z: 0.075, upper: 0.044, lower: 0.044, hind: false, beat: 0 },
  { x: 0.025, hip: 0.085, z: -0.085, upper: 0.045, lower: 0.045, hind: true, beat: 0 },
  { x: -0.025, hip: 0.085, z: -0.085, upper: 0.045, lower: 0.045, hind: true, beat: 0.5 },
];
const FOX: Habits = { nimble: 2, round: 0.17, pace: 0.32, range: 7, shy: 3.4, pastimes: [['sit', 9], ['look', 4], ['look', 6]] };
const FOX_GAIT: Gait = { legs: FOX_LEGS, stride: 0.15, lift: 0.02, down: 0.55, reach: 0.055, quick: 4 };
const PAW = 0.001; // how high its ankles are: its paws reach a hair below them
const RUST = '#c9682f';
const CREAM = '#f3e6d2';
const SOOT = '#3a2c2a';

export const fox: Thing<Walking> = {
  id: 'fox', name: 'Fox', group: 'Animals', variants: 1, size: { long: 1.1, high: 0.45 },
  acts: [['', 'Out and about'], ['walk', 'Trot'], ['sit', 'Sit'], ['look', 'Look about'], ['watch', 'Notice you']],
  recipe(_look, seed, level) {
    return {
      body: make(seed, level, (s) => {
        s.skin([ring(-0.115, 0.118, 0.012, 0.016), ring(-0.1, 0.115, 0.032, 0.034), ring(-0.05, 0.111, 0.036, 0.038), ring(0.01, 0.107, 0.035, 0.04),
          ring(0.06, 0.109, 0.037, 0.044), ring(0.095, 0.118, 0.03, 0.038), ring(0.11, 0.126, 0.014, 0.02)],
          (t, round) => fur(Math.cos(round) < -0.55 || (t > 0.82 && Math.cos(round) < 0.2) ? CREAM : RUST), 14);
        tufts(s, 90, 0.034, 0.112, RUST);
      }),
      neck: make(seed, level, (s) => s.skin([ring(-0.02, 0, 0.026, 0.032), ring(0.045, 0, 0.021, 0.022)], (_t,
        round) => fur(Math.cos(round) < -0.2 ? CREAM : RUST), 12)),
      head: make(seed, level, (s) => {
        s.skin([ring(-0.026, 0, 0.018, 0.018), ring(-0.004, 0.002, 0.031, 0.026), ring(0.016, 0, 0.026, 0.021), ring(0.032, -0.005, 0.013,
          0.012), ring(0.056, -0.008, 0.0075, 0.0075)],
          (t, round) => fur(Math.cos(round) < -0.1 && t > 0.15 ? CREAM : RUST), 14);
        s.ball([0, -0.005, 0.058], [0.0055, 0.005, 0.005], EYE, 8, 6);
        eyes(s, 0.0195, 0.006, 0.02, 0.0042);
        for (const m of [-1, 1]) {
          s.frame(stand(m * 0.019, 0.02, -0.004, 0, 1, -0.1, -m * 0.2), () => {
            s.tube([0, 0, 0], [0, 0.036, 0], 0.0125, 0, fur(RUST), 6);
            s.level(2, () => s.tube([0, 0.023, 0], [0, 0.0375, 0], 0.0058, 0, fur(SOOT), 6));
            s.level(3, () => s.tube([0, 0.002, 0.004], [0, 0.026, 0.0035], 0.0085, 0, fur(CREAM), 6));
          });
          s.level(4, () => { // whiskers
            for (let k = 0; k < 4; k++) s.tube([m * 0.007, -0.009, 0.048], [m * 0.032, -0.014 + k * 0.005, 0.044], 0.0004, 0.0002, { color: '#4a3a36' }, 3);
          });
        }
      }),
      tail: make(seed, level, (s) => {
        s.skin([ring(-0.155, 0, 0.004, 0.004), ring(-0.135, 0, 0.016, 0.016), ring(-0.09, 0, 0.023, 0.023), ring(-0.04, 0, 0.018, 0.018),
          ring(0, 0, 0.009, 0.009)],
          (t) => fur(t < 0.24 ? CREAM : RUST), 12);
      }),
      upper: make(seed, level, (s) => s.tube([0, 0.014, 0], [0, -0.045, 0], 0.017, 0.0085, fur(RUST), 8)),
      lower: make(seed, level, (s) => {
        s.tube([0, 0.004, 0], [0, -0.04, 0], 0.0082, 0.0062, fur(SOOT), 7);
        s.ball([0, -0.0405, 0.004], [0.0085, 0.005, 0.0125], fur(SOOT), 8, 5);
        s.level(3, () => { for (const x of [-0.004, 0, 0.004]) s.ball([x, -0.041, 0.014], [0.0026, 0.0035, 0.005], fur(SOOT), 6, 4); });
      }),
    };
  },
  start: (seed, at) => square(settle(seed, at, 'sit'), FOX_GAIT),
  step: (s, senses, dt) => tread(s, roam(s, FOX, senses, dt), FOX_GAIT, senses, dt),
  where: (s, senses) => onGround(s, FOX, senses, 0.09),
  pose(s, senses): Pose {
    const t = senses.time + s.seed;
    const sit = s.seated;
    // when it sits its forelegs still stand, so it sinks as far as they allow and its hocks fold under it
    const tip = sit * 0.36;
    const feet = holds(onGround(s, FOX, senses, 0.09), s.feet);
    const bodyAt = (drop: number): Mat4 => hinge(0, -drop, 0, -tip);
    const hips = (body: Mat4) => FOX_LEGS.map((leg) => apply(body, [leg.x, leg.hip, leg.z]));
    const body = bodyAt(sag(hips(bodyAt(0)).map(([x, hip, z], k) => ({ ...FOX_LEGS[k], x, hip, z })), feet, PAW, FOX_GAIT, s.going));
    const { upper, lower } = limbs(hips(body).map((hip, k) => onFoot(FOX_LEGS[k], hip, feet[k], PAW)));
    const look = Math.sin(t * 0.45) * 0.7 * (1 - s.going) * (1 - s.alert);
    const neck = times(body, hinge(0, 0.132, 0.09, -0.75 + tip * 0.35 + s.going * 0.3));
    const head = times(neck, hinge(0, 0.004, 0.05, 0.75 + tip * 0.65 - s.going * 0.3 + Math.sin(t * 0.8) * 0.05, look));
    const wag = Math.sin((s.gone / FOX_GAIT.stride) * TAU) * 0.12 * s.going + Math.sin(t * 0.9) * 0.1;
    const tail = times(body, hinge(0, 0.118, -0.108, mix(-0.32, -0.15, sit) + tip * 0.9, wag + sit * 1.1));
    return { body: [body], neck: [neck], head: [head], tail: [tail], upper, lower };
  },
  joins: {
    animals(site) {
      const d = site.dice('dens');
      const { land } = site;
      for (let k = 0, got = 0; k < 900 && got < 7; k++) {
        const [x, z] = [d.between(-110, 110), d.between(-100, 100)];
        const edge = hills(x / 30 + 60, z / 30, 3);
        if (edge < 0.45 || edge > 0.56 || !site.open(x, z, 3) || land.slope(x, z) > 0.4 || !site.free(x, z, 0.8)) continue;
        site.take(x, z, 6);
        site.put({ x, z, index: got, seed: k + 1 });
        got++;
      }
    },
  },
};

/** Short strokes of fur that lie back along a body. */
function tufts(s: Shaper, many: number, r: number, y: number, color: string): void {
  const d = s.dice('fur');
  s.level(4, () => {
    for (let k = 0; k < many; k++) {
      const [a, z] = [d.between(-1.9, 1.9), d.between(-0.08, 0.08)];
      const [x, up] = [Math.sin(a) * r, y + Math.cos(a) * (r + 0.004)];
      s.tube([x * 0.8, y + (up - y) * 0.8, z + 0.005], [x * 1.09, up + Math.cos(a) * 0.002, z - 0.012], 0.0017, 0, fur(color), 3, false);
    }
  });
}
