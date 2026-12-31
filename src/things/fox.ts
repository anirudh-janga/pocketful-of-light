import type { Pose, Senses, Thing } from '../core/thing.ts';
import type { Level } from '../core/shape.ts';
import { apply, stand, times } from '../lib/matrix.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { TAU, hills, mix, smooth } from '../lib/numbers.ts';
import { hinge, limbs, onFoot } from '../abilities/legs.ts';
import type { Leg } from '../abilities/legs.ts';
import { called, onGround, petted, roam, settle } from '../abilities/roam.ts';
import type { Habits } from '../abilities/roam.ts';
import { holds, sag, square, tread } from '../abilities/steps.ts';
import type { Gait, Walking } from '../abilities/steps.ts';
import { blink, eyes, flow, fur, lid, lids, make, ring } from './creature.ts';
import type { Eyes } from './creature.ts';
// The fox: 40 cm at the shoulder, with a tail nearly as long as its body. It is drawn round, with a
// large head and ears and a thick brush. It trots, the fore foot on one side with the hind foot on
// the other. It sits as a dog does, on its rump, with the brush laid round its flank.
const [RUST, CREAM, SOOT] = ['#d9743a', '#f8ecda', '#43312e'];
const [HIP, FORE, HIND] = [0.08, 0.058, -0.062]; // how high its legs begin, and how far along
const [UPPER, LOWER, PAW] = [0.038, 0.036, 0.0095];
const legAt = (m: number, z: number, beat: number): Leg => ({ x: m * 0.023, hip: HIP, z, upper: UPPER, lower: LOWER, hind: z < 0, beat });
const LEGS: readonly Leg[] = [legAt(1, FORE, 0.5), legAt(-1, FORE, 0), legAt(1, HIND, 0), legAt(-1, HIND, 0.5)];
const WAYS: Habits = { nimble: 2, round: 0.17, pace: 0.3, range: 7, shy: 3.4, pastimes: [['sit', 10], ['look', 4], ['sit', 7]], sits: true };
const GAIT: Gait = { legs: LEGS, stride: 0.14, lift: 0.02, down: 0.55, reach: 0.055, quick: 4, sat: [-0.018, -0.018, 0.04, 0.04] };
const HALF = 0.075; // from its middle to its feet, to lie as the ground does
const EYES: Eyes = { x: 0.0245, y: 0.0065, z: 0.024, turn: 0.7, r: 0.0098, from: 1 };
const BODY = flow([ring(-0.098, 0.1, 0.004, 0.005), ring(-0.087, 0.1, 0.028, 0.03), ring(-0.055, 0.099, 0.0395, 0.04), ring(-0.01, 0.098, 0.036, 0.037),
  ring(0.035, 0.101, 0.036, 0.039), ring(0.066, 0.108, 0.029, 0.034), ring(0.083, 0.113, 0.015, 0.019), ring(0.089, 0.115, 0.003, 0.004)]);
const [ROOT, BRUSH] = [0.055, 0.12]; // the tail in two parts, and how long each is

function parts(seed: number, level: Level) {
  return {
    body: make(seed, level, (s) => {
      s.skin(BODY, (_t, round) => fur(Math.cos(round) < -0.6 ? CREAM : RUST), 10);
      s.ball([0, 0.105, 0.066], [0.0275, 0.034, 0.029], fur(CREAM), 8, 6); // a soft bib
    }),
    head: make(seed, level, (s) => {
      s.ball([0, 0.004, 0], [0.04, 0.034, 0.035], fur(RUST), 12, 8);
      for (const m of [-1, 1]) s.ball([m * 0.0215, -0.0105, 0.009], [0.0225, 0.0165, 0.0215], fur(CREAM), 8, 6); // white cheeks
      s.skin([ring(0.02, -0.004, 0.018, 0.0145), ring(0.036, -0.0075, 0.012, 0.0098), ring(0.047, -0.0085, 0.007, 0.006)],
        (_t, round) => fur(Math.cos(round) < 0.25 ? CREAM : RUST), 8);
      s.ball([0, -0.0055, 0.0485], [0.0062, 0.0052, 0.0048], { color: '#2a1d1a', kind: 'metal' }, 8, 6);
      eyes(s, EYES);
      s.level(3, () => {
        for (const m of [-1, 1]) for (let k = 0; k < 3; k++) {
          s.tube([m * 0.009, -0.009, 0.041], [m * 0.034, -0.014 + k * 0.006, 0.037], 0.0005, 0.0002, { color: '#5a4640' }, 3);
        }
      });
    }),
    lid: make(seed, level, (s) => lid(s, EYES, fur(RUST))),
    ear: make(seed, level, (s) => {
      s.tube([0, -0.009, 0], [0, 0.031, 0], 0.0205, 0.0078, fur(RUST), 7, false);
      s.tube([0, 0.03, 0], [0, 0.0445, 0], 0.0083, 0.0012, fur(SOOT), 7, false);
      s.tube([0, 0, 0.0065], [0, 0.031, 0.004], 0.0158, 0.003, fur(CREAM), 6, false);
    }),
    tail: make(seed, level, (s) => s.skin([ring(-ROOT - 0.008, 0, 0.018, 0.018), ring(-0.03, 0, 0.016, 0.016), ring(0.006, 0, 0.009, 0.009)], fur(RUST), 8)),
    brush: make(seed, level, (s) => s.skin(flow([ring(-BRUSH, 0, 0.002, 0.002), ring(-0.105, 0, 0.015, 0.015), ring(-0.065, 0, 0.0265, 0.0265),
      ring(-0.02, 0, 0.024, 0.024), ring(0.012, 0, 0.013, 0.013), ring(0.018, 0, 0.003, 0.003)]), (t) => fur(t < 0.26 ? CREAM : RUST), 8)),
    haunch: make(seed, level, (s) => s.ball([0, 0, 0], [0.0165, 0.031, 0.029], fur(RUST), 9, 7)),
    upper: make(seed, level, (s) => s.ball([0, -0.012, 0], [0.0145, 0.0315, 0.0165], fur(RUST), 8, 6)),
    lower: make(seed, level, (s) => {
      s.ball([0, 0, 0], [0.0108, 0.0108, 0.0108], fur(RUST), 6, 4);
      s.tube([0, 0, 0], [0, -LOWER, 0], 0.0102, 0.0088, fur(SOOT), 7, false);
    }),
    paw: make(seed, level, (s) => s.ball([0, -PAW + 0.0082, 0.0055], [0.0112, 0.0082, 0.0155], fur(SOOT), 6, 5)),
  };
}

const READY = 0.34; // how far it is into sitting while it still steps its feet together
/** What it does next. It lets itself down only once both hind feet have come forward under it. */
function next(s: Walking, senses: Senses, dt: number): Walking {
  const n = roam(s, WAYS, senses, dt);
  const under = holds(onGround(s, WAYS, senses, HALF), s.feet).slice(2).every(({ at, lifted }) => at[2] > HIND + 0.025 && lifted === 0);
  return tread(s, under || s.seated > READY ? n : { ...n, seated: Math.min(n.seated, READY) }, GAIT, senses, dt);
}

/** The body, turned up about its hips as it sits, with them on the ground, and lowered by `drop`. */
const bodyAt = (sit: number, drop: number, breath = 0): Mat4 =>
  times(hinge(0, mix(HIP, 0.031, sit) - drop + breath, HIND, -0.66 * sit), stand(0, -HIP, -HIND));
/** Where each leg begins. The shoulders slide a little on the chest as it sits. */
const roots = (body: Mat4, sit: number): V3[] => LEGS.map((l) => apply(body, l.z > 0 ? [l.x, l.hip - sit * 0.013, l.z - sit * 0.007] : [l.x, l.hip, l.z]));

function pose(s: Walking, feet: ReturnType<typeof holds>, time: number): Pose {
  const t = time + s.seed;
  const { joy, going } = s;
  const sit = smooth(READY, 1, s.seated);
  const still = 1 - going;
  const drop = sag(roots(bodyAt(sit, 0), sit).map(([x, hip, z], k) => ({ ...LEGS[k], x, hip, z })), feet, PAW, GAIT, going);
  const body = bodyAt(sit, drop, Math.sin(t * 1.9) * 0.0006 * still);
  const hips = roots(body, sit);
  const { upper, lower, foot } = limbs(hips.map((hip, k) => onFoot(LEGS[k], hip, feet[k], PAW, 0.6)));
  const own = still * (1 - Math.max(s.alert, joy));
  const nod = Math.sin((s.gone / GAIT.stride) * TAU * 2) * 0.03 * going;
  const [nx, ny, nz] = apply(body, [0, 0.146 - sit * 0.004, 0.082 + sit * 0.006]);
  const tilt = Math.sin(t * 0.43) * 0.07 * own + s.alert * 0.2 + Math.sin(t * 2.1) * joy * 0.12; // its head to one side, when it sees you
  const lift = nod + Math.sin(t * 0.8) * 0.04 * own - joy * 0.22;
  const head = hinge(nx, ny, nz, lift, Math.sin(t * 0.45) * 0.6 * own + s.facing, tilt);
  const flick = (m: number): number => Math.max(0, Math.sin(t * 0.61 + m * 2) - 0.94) * 5;
  const ears = [-1, 1].map((m) => times(head, hinge(m * 0.0235, 0.027, -0.006, -0.12 - joy * 0.45, m * 0.35, -m * (0.24 + joy * 0.25 + flick(m)))));
  // the brush streams out behind it, or lies on the ground round its flank
  const wag = Math.sin((s.gone / GAIT.stride) * TAU) * 0.13 * going + Math.sin(t * 0.9) * 0.09 * still * (1 - sit * 0.7) + Math.sin(t * 8) * 0.13 * joy;
  const [tx, ty, tz] = apply(body, [0, 0.105, -0.088]);
  const tail = hinge(tx, ty, tz, mix(-0.32, 0.02, sit), wag * (1 - sit) - sit * 1.15);
  const [bx, by, bz] = apply(tail, [0, 0, -ROOT]);
  const high = mix(by, 0.0265 + joy * 0.012, smooth(0.4, 1, sit)) + Math.sin(sit * Math.PI) * 0.022; // lifted as it sweeps round
  const brush = hinge(bx, high, bz, mix(-0.06, 0, sit), wag * mix(2.2, 0.9, sit) - sit * 2.55);
  return {
    body: [body], head: [head], ear: ears, lid: lids(head, EYES, Math.max(blink(t), smooth(0.35, 0.8, joy))), tail: [tail], brush: [brush],
    haunch: [2, 3].map((k) => hinge(hips[k][0] + Math.sign(LEGS[k].x) * 0.006, hips[k][1] + mix(0.006, 0.012, sit), hips[k][2] + sit * 0.014, -sit * 0.5)),
    upper, lower, paw: foot,
  };
}

export const fox: Thing<Walking> = {
  id: 'fox', name: 'Fox', group: 'Animals', variants: 1, size: { long: 1, high: 0.5 },
  acts: [['', 'Out and about'], ['walk', 'Trot'], ['sit', 'Sit'], ['look', 'Look about'], ['watch', 'Notice you'], ['pet', 'Being petted']],
  recipe: (_look, seed, level) => parts(seed, level),
  start: (seed, at) => square(settle(seed, at, 'sit'), GAIT),
  step: next,
  where: (s, senses) => onGround(s, WAYS, senses, HALF),
  pose: (s, senses) => pose(s, holds(onGround(s, WAYS, senses, HALF), s.feet), senses.time),
  joins: {
    animals(site) {
      const d = site.dice('dens');
      const { land } = site;
      const [sx, sz] = land.map.station;
      for (let k = 0, got = 0; k < 4000 && got < 7; k++) {
        const [x, z] = [d.between(-110, 110), d.between(-100, 100)];
        const edge = hills(x / 30 + 60, z / 30, 3); // where the wood begins
        const right = got ? edge > 0.45 && edge < 0.56 : Math.hypot(x - sx, z - sz) < 40; // the first is a walk from the station
        if (!right || !site.open(x, z, 3) || land.slope(x, z) > 0.4 || !site.free(x, z, 0.8)) continue;
        site.take(x, z, 6);
        site.graze(x, z, 2.2); // trodden short, where it sits
        site.put({ x, z, index: got, seed: k + 1 });
        got++;
      }
    },
  },
  use: { text: () => 'Pet the fox', act: petted, call: called, near: 1.5, middle: [0, 0.12, 0.03], round: 0.16, over: 0.12 },
};
