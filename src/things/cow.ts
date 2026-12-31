import type { Pose, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Level, Paint, Ring, Shape } from '../core/shape.ts';
import { stand, times } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { TAU, mix, smooth } from '../lib/numbers.ts';
import { fold, hinge, limbs, onFoot } from '../abilities/legs.ts';
import type { Hold, Leg } from '../abilities/legs.ts';
import { called, onGround, petted, roam, settle } from '../abilities/roam.ts';
import type { Habits, Roaming } from '../abilities/roam.ts';
import { holds, sag, square, tread } from '../abilities/steps.ts';
import type { Gait, Walking } from '../abilities/steps.ts';
import { about } from '../abilities/year.ts';
// The Alpine cow, 140 cm at the shoulder. Her markings, bell and ears held out wide come from the photographs
// in references/wildlife. The rest is drawn to be loved: a round body on short legs, a large head and large dark eyes.
const make = (seed: number, level: Level, draw: (s: Shaper) => void): Shape => {
  const s = new Shaper(seed, level);
  draw(s);
  return s.done();
};
const ring = (z: number, y: number, wide: number, high: number): Ring => ({ at: [0, y, z], wide, high });
const fur = (color: string): Paint => ({ color, kind: 'fur' });
const EYE: Paint = { color: '#2a1d1a', kind: 'metal' };
const SHINE: Paint = { color: '#ffffff', kind: 'lamp' };
const GOLD: Paint = { color: '#e0b04a', kind: 'metal' };
const NOSE: { at: V3; size: V3 } = { at: [0, -0.034, 0.118], size: [0.069, 0.046, 0.044] };

/** The curls on her brow. */
function tuft(s: Shaper, paint: Paint): void {
  const curls = [
    [0, 0.09, 0.028, 0.024], [-0.021, 0.095, 0.012, 0.022], [0.022, 0.096, 0.01, 0.021], [0.007, 0.104, -0.012, 0.024], [0.004, 0.074, 0.056, 0.016],
  ];
  for (const [x, y, z, r] of curls) s.ball([x, y, z], [r, r * 0.8, r * 1.15], paint, 9, 6);
}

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

const [UPPER, LOWER, HOOF, HIP] = [0.1, 0.078, 0.034, 0.206];
// A fore foot lands a quarter of a stride after the hind foot on its own side, as on film of a bison calf by the US National Park
// Service. https://archive.org/details/nps-video-grca-north-rim-bison-in-meadow---b-roll-video from 17.4 s
const COW_LEGS: readonly Leg[] = [
  { x: 0.088, hip: HIP, z: 0.155, upper: UPPER, lower: LOWER, hind: false, beat: 0.75 },
  { x: -0.088, hip: HIP, z: 0.155, upper: UPPER, lower: LOWER, hind: false, beat: 0.25 },
  { x: 0.088, hip: HIP, z: -0.175, upper: UPPER, lower: LOWER, hind: true, beat: 0 },
  { x: -0.088, hip: HIP, z: -0.175, upper: UPPER, lower: LOWER, hind: true, beat: 0.5 },
];
const COW: Habits = { nimble: 0.8, round: 0.3, pace: 0.2, range: 4.5, shy: 2.2, pastimes: [['graze', 16], ['graze', 24], ['look', 6]] };
const GAIT: Gait = { legs: COW_LEGS, stride: 0.26, lift: 0.03, down: 0.7, reach: 0.115, quick: 1.8 };
const SQUARE: readonly Hold[] = COW_LEGS.map((leg) => ({ at: [leg.x, 0, leg.z], up: [0, 1, 0], turn: 0, lifted: 0 }));
interface Coat {
  name: string; coat: string; leg: string; sock: string; ear: string; inner: string; tuft: string; nose: string; round: string
  /** the colour of its patches, if it has any */
  patch?: string;
}
const COWS: readonly Coat[] = [
  { name: 'Brown', coat: '#a87c55', leg: '#a1764f', sock: '#f0e4cf', ear: '#94683f', inner: '#efc0ae', tuft: '#f0e2c8', nose: '#efb5a6', round: '#f4e9d6' },
  { name: 'Red and white', coat: '#f6eee0', leg: '#f3eadb', sock: '#f3eadb', ear: '#9a5334', inner: '#efbcaa',
    tuft: '#f8f1e4', nose: '#f0b3a6', round: '#f6eee0', patch: '#a4583a' },
];

/** Where the patches of one cow lie: over each shoulder, on the ribs and on the hip, no two sides alike. */
function patches(s: Shaper): (at: V3) => number {
  const d = s.dice('patches');
  const blots = [-1, 1].flatMap((side) => ([[0.2, 0.11, 0.16], [0, 0.07, 0.11],
      [-0.23, 0.095, 0.14]] as const).map(([z, long, high]) => {
    const size = d.between(0.82, 1.25);
    return { z: z + d.between(-0.035, 0.035), round: side * d.between(0.85, 1.35), long: long * size * d.between(0.85, 1.2), high: high * size };
  }));
  return ([x, y, z]) => {
    const round = Math.atan2(x, y - 0.32); // 0 along the back, a quarter turn at the middle of each side
    return Math.max(...blots.map((b) => (1 - Math.hypot((z - b.z) / b.long, ((round - b.round) * 0.14) / b.high)) * 1.3));
  };
}

const EYES = { x: 0.073, y: 0.026, z: 0.047, turn: 0.95, r: 0.031 } as const;
/** How far she sinks when she lies down. */
export const LOW = 0.135;

/** How a cow holds herself. `low` is how far she has sunk down, with her legs folded under her. */
export function cowPose(
  t: number, s: Pick<Roaming, 'gone' | 'going' | 'down' | 'alert'> & Partial<Pick<Roaming, 'joy' | 'facing'>>, low = 0, feet: readonly Hold[] = SQUARE,
): Pose {
  const still = 1 - s.going;
  const { joy = 0, facing = 0 } = s;
  const [own, sway] = [1 - Math.max(s.alert, joy), Math.sin(t * 2.1) * joy];
  const chew = Math.sin(t * 5) * 0.02 * still;
  const nod = Math.sin((s.gone / GAIT.stride) * TAU * 2) * 0.03 * s.going;
  const bob = Math.abs(Math.sin((s.gone / GAIT.stride) * TAU)) * 0.006 * s.going;
  const breath = Math.sin(t * 1.4) * 0.0015 * still;
  const up = bob + breath - (low || sag(COW_LEGS, feet, HOOF, GAIT, s.going));
  const legs = low ? fold(COW_LEGS, low) : limbs(COW_LEGS.map((leg, k) => onFoot(leg, [leg.x, leg.hip + up, leg.z], feet[k], HOOF, 0.35)));
  const raise = mix(-0.42, 0.95, s.down) + nod - s.alert * 0.16 + joy * 0.12;
  const neck = hinge(0, 0.395 + up - s.down * 0.055, 0.165, raise, Math.sin(t * 0.3) * 0.3 * (1 - s.down) * still * own + facing * 0.6);
  const tilt = Math.sin(t * 0.43) * 0.1 * (1 - s.down) * still * (1 - joy) + s.alert * 0.14 + sway * 0.16; // her head to one side, when she sees you
  const head = times(neck, hinge(0, 0.022, 0.115, mix(0.42, 0.28, s.down) + chew * (1 - joy) - joy * 0.16, facing * 0.4 + sway * 0.08, tilt));
  const idle = Math.sin(t * 1.9) * 0.3 * smooth(0.2, 0.8, Math.sin(t * 0.7));
  const swish = mix(idle, Math.sin(t * 4.2) * 0.45, joy);
  const shut = Math.max(blink(t), smooth(0.35, 0.8, joy)); // she shuts her eyes for as long as she likes it
  const flick = Math.max(0, Math.sin(t * 0.9) - 0.93) * 9;
  return {
    body: [stand(0, up, 0)], neck: [neck], head: [head], strap: [neck],
    bell: [times(neck, stand(0, -0.088, 0.088, 0, 1, -raise))],
    lid: [-1, 1].map((m) => times(head, hinge(m * EYES.x, EYES.y, EYES.z, mix(-2.95, 0, shut), m * EYES.turn))),
    ear: [-1, 1].map((m) => times(head, hinge(m * 0.074, 0.052, -0.022, 0.1, 0,
      -m * (1.72 - s.alert * 0.3 + joy * 0.35 + Math.sin(t * 1.1 + m) * 0.05 - (m > 0 ? flick : 0) * Math.sin(t * 22) * 0.2)))),
    tail: [hinge(0, 0.43 + up, -0.272, 0.22 - low * 2, 0, swish)], ...legs,
  };
}

/** Her eyes shut for a moment every few seconds: 0 open, 1 shut. */
function blink(t: number): number {
  const into = t % 4.7;
  return into < 0.26 ? Math.sin((into / 0.26) * Math.PI) : 0;
}

/** Where the herds graze. Each has its barn close by. */
export const PASTURES = [[-74, 4], [-24, -52], [30, -50], [62, 40], [-12, 62]] as const;

export const cow: Thing<Walking> = {
  id: 'cow', name: 'Alpine cow', group: 'Animals', looks: COWS.map((c) => c.name), variants: 2, solid: 0.35,
  size: { long: 2.1, high: 1.4 },
  about: (_look, year) => about(year, 0, 2), // cattle spend the winter in the warm of the barn
  acts: [['', 'A day in the meadow'], ['walk', 'Walk'], ['graze', 'Graze'], ['look', 'Chew and look about'], ['watch', 'Notice you'], ['pet', 'Being petted']],
  recipe(look, seed, level) {
    const c = COWS[look];
    const pied = (mark: (at: V3) => number): Paint => (c.patch ? { color: c.patch, kind: 'pied', mark } : fur(c.coat));
    return {
      body: make(seed, level, (s) => {
        const coat = pied(patches(s));
        s.skin(flow([ring(-0.302, 0.352, 0.03, 0.035), ring(-0.283, 0.345, 0.092, 0.095), ring(-0.2, 0.332, 0.15, 0.147),
          ring(-0.08, 0.32, 0.17, 0.162), ring(0.06, 0.32, 0.17, 0.162), ring(0.16, 0.336, 0.15, 0.155),
          ring(0.235, 0.355, 0.1, 0.118), ring(0.262, 0.362, 0.035, 0.045)]), coat, 18);
        s.level(2, () => {
          s.ball([0, 0.172, -0.115], [0.062, 0.036, 0.062], { color: '#efb9a8', kind: 'fur' }, 10, 6); // udder
          for (const m of [-1, 1]) {
            s.ball([m * 0.085, 0.27, 0.155], [0.068, 0.115, 0.082], coat, 12, 8); // shoulder
            s.ball([m * 0.088, 0.275, -0.18], [0.072, 0.12, 0.092], coat, 12, 8); // thigh
          }
        });
      }),
      neck: make(seed, level, (s) => {
        const paint = pied(([, y]) => 0.55 + y * 8); // the throat stays pale
        s.skin(flow([ring(-0.085, -0.045, 0.03, 0.03), ring(-0.06, -0.04, 0.09, 0.09), ring(-0.01, -0.018, 0.1, 0.108),
          ring(0.05, 0, 0.09, 0.095), ring(0.115, 0.014, 0.076, 0.076)]), paint, 14);
      }),
      head: make(seed, level, (s) => {
        const face = c.patch ? pied(([x, y, z]) => (Math.abs(x) - 0.034 - Math.max(0, z - 0.03) * 0.7 + Math.min(0, y) * 0.5) * 26) : fur(c.coat);
        s.skin(flow([ring(-0.092, 0.012, 0.025, 0.028), ring(-0.074, 0.013, 0.072, 0.072), ring(-0.022, 0.014, 0.102, 0.095),
          ring(0.035, 0.007, 0.101, 0.09), ring(0.08, -0.008, 0.084, 0.074), ring(0.115, -0.02, 0.066, 0.056), ring(0.13, -0.024, 0.03, 0.03)]), face, 18);
        s.ball([0, -0.03, 0.094], [0.083, 0.058, 0.05], fur(c.round), 13, 7); // a pale ring round the nose
        s.ball(NOSE.at, NOSE.size, fur(c.nose), 13, 7);
        s.level(2, () => { for (const m of [-1, 1]) { // small round horns
          s.frame(stand(m * 0.047, 0.088, -0.025, 0, 1, -0.05, -m * 0.5), () => {
            s.tube([0, 0, 0], [0, 0.03, 0], 0.0165, 0.0125, { color: '#eadcc0' }, 10, false);
            s.ball([0, 0.03, 0], [0.0125, 0.016, 0.0125], { color: '#d3bd98' }, 10, 7);
          });
        } });
        s.level(2, () => {
          for (const m of [-1, 1]) {
            s.frame(stand(m * EYES.x, EYES.y, EYES.z, m * EYES.turn), () => {
              s.ball([0, 0, 0], [0.028, EYES.r, EYES.r], EYE, 14, 9);
              s.ball([-m * 0.007, 0.014, 0.0216], [0.0088, 0.0095, 0.005], SHINE, 10, 6); // the light in her eye
              s.ball([m * 0.009, -0.011, 0.0255], [0.0042, 0.0045, 0.003], SHINE, 8, 5);
            });
            s.ball([m * 0.075, -0.02, 0.064], [0.018, 0.016, 0.018], fur(c.patch ? '#cf8468' : '#cc8d6a'), 12, 7); // cheeks
            s.ball([m * 0.03, -0.018, NOSE.at[2] + 0.0335], [0.0105, 0.0075, 0.006], { color: '#a8685c' }, 9, 6);
          }
          tuft(s, fur(c.tuft));
        });
        s.level(3, () => { // a small smile
          const on = (k: number): V3 => {
            const x = k * 0.0085;
            const y = -0.026 + k * k * 0.0011;
            const { size: [a, b, d], at } = NOSE;
            return [x, at[1] + y, at[2] + d * Math.sqrt(1 - (x / a) ** 2 - (y / b) ** 2)];
          };
          for (let k = -4; k < 4; k++) s.tube(on(k), on(k + 1), 0.0021, 0.0021, { color: '#9b5f54' }, 4, false);
        });
      }),
      lid: make(seed, level, (s) => s.level(2, () => {
        const r = EYES.r + 0.0045;
        const at = (a: number, b: number): V3 => [Math.sin(a) * Math.cos(b) * r * 0.93, Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r];
        const lash = (k: number): V3 => {
          const [x, y, z] = at((k / 8) * 1.1, -0.42 + (k / 8) ** 2 * 0.42);
          return [x * 1.02, y * 1.02, z * 1.02];
        };
        const skin = fur(c.patch ?? c.coat);
        const [M, N] = [10, 6];
        const [i, j] = [(k: number) => -Math.PI / 2 + (k / M) * Math.PI, (k: number) => -Math.PI / 2 + (k / N) * Math.PI];
        for (let k = 0; k < M; k++) for (let l = 0; l < N; l++) {
          const four = [at(i(k), j(l)), at(i(k + 1), j(l)), at(i(k + 1), j(l + 1)), at(i(k), j(l + 1))];
          const use = l === 0 ? [four[0], four[2], four[3]] : l === N - 1 ? four.slice(0, 3) : four;
          s.face(use, skin, [0, 0, 0], use);
        }
        s.level(3, () => { for (let k = -8; k < 8; k += 2) s.tube(lash(k), lash(k + 2), 0.0024, 0.0024, { color: '#4a332b' }, 4, false); });
      })),
      ear: make(seed, level, (s) => {
        s.ball([0, 0.052, 0], [0.034, 0.062, 0.014], fur(c.ear), 10, 7);
        s.level(2, () => s.ball([0, 0.052, 0.006], [0.023, 0.048, 0.0115], fur(c.inner), 12, 8));
      }),
      bell: make(seed, level, (s) => s.level(2, () => {
        s.tube([0, 0.004, 0], [0, -0.012, 0], 0.016, 0.027, GOLD, 14);
        s.tube([0, -0.012, 0], [0, -0.05, 0], 0.027, 0.037, GOLD, 14);
        s.level(3, () => {
          s.tube([0, -0.047, 0], [0, -0.053, 0], 0.0395, 0.0395, GOLD, 14);
          s.ball([0, -0.056, 0], [0.01, 0.012, 0.01], { color: '#7d6232', kind: 'metal' }, 8, 6);
        });
      })),
      strap: make(seed, level, (s) => s.level(2, () => {
        s.skin([ring(0.072, 0.005, 0.0905, 0.0935), ring(0.094, 0.01, 0.0865, 0.0885)], { color: '#b0523f' }, 20);
      })),
      tail: make(seed, level, (s) => {
        s.tube([0, 0.004, 0.012], [0, -0.05, -0.018], 0.018, 0.014, fur(c.coat), 8);
        s.tube([0, -0.05, -0.018], [0, -0.17, -0.016], 0.014, 0.01, fur(c.coat), 8);
        s.level(2, () => {
          s.ball([0, -0.195, -0.016], [0.026, 0.042, 0.026], fur(c.patch ?? c.tuft), 10, 7);
          s.ball([0, -0.228, -0.016], [0.015, 0.028, 0.015], fur(c.patch ?? c.tuft), 9, 6);
        });
      }),
      upper: make(seed, level, (s) => {
        s.tube([0, 0.04, 0], [0, -UPPER, 0], 0.056, 0.042, fur(c.leg), 12);
        s.level(2, () => s.ball([0, -UPPER, 0], [0.0455, 0.034, 0.0455], fur(c.leg), 14, 8)); // knee
      }),
      lower: make(seed, level, (s) => {
        s.tube([0, 0.005, 0], [0, -LOWER, 0], 0.0425, 0.034, fur(c.sock), 12);
        s.level(2, () => s.ball([0, -LOWER, 0], [0.034, 0.014, 0.034], fur(c.sock), 12, 6)); // her ankle bends in here
      }),
      foot: make(seed, level, (s) => {
        s.tube([0, 0.004, 0], [0, -HOOF, 0.003], 0.04, 0.046, { color: '#6d5347' }, 12);
        s.level(3, () => s.box([0, -0.016, 0.042], [0.004, 0.032, 0.01], { color: '#4b3830' })); // hooves are split in two
      }),
    };
  },
  start: (seed, at) => square(settle(seed, at, 'graze'), GAIT),
  step: (s, senses, dt) => tread(s, roam(s, COW, senses, dt), GAIT, senses, dt),
  where: (s, senses) => onGround(s, COW, senses, 0.28),
  pose: (s, senses) => cowPose(senses.time + s.seed, s, 0, holds(onGround(s, COW, senses, 0.28), s.feet)),
  use: { text: () => 'Pet the cow', act: petted, call: called, near: 1.6, middle: [0, 0.4, 0.12], round: 0.34 },
  joins: {
    animals(site) {
      const d = site.dice('herds');
      const { land } = site;
      for (const [hx, hz] of PASTURES) {
        site.graze(hx, hz, 13, 0.55);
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
