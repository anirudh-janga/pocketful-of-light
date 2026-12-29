import type { Pose, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Level, Paint, Ring, Shape } from '../core/shape.ts';
import { apply, stand, times } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { TAU, hills, mix, smooth } from '../lib/numbers.ts';
import { bend, fourLegs, hinge } from '../abilities/legs.ts';
import type { Leg } from '../abilities/legs.ts';
import { onGround, roam, settle } from '../abilities/roam.ts';
import type { Habits, Roaming } from '../abilities/roam.ts';
import { afloat, drift } from '../abilities/float.ts';
import type { Floating } from '../abilities/float.ts';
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
const FOX_LEGS: readonly Leg[] = [
  { x: 0.025, hip: 0.085, z: 0.075, upper: 0.044, lower: 0.044, hind: false, beat: 0.25 },
  { x: -0.025, hip: 0.085, z: 0.075, upper: 0.044, lower: 0.044, hind: false, beat: 0.75 },
  { x: 0.025, hip: 0.085, z: -0.085, upper: 0.045, lower: 0.045, hind: true, beat: 0 },
  { x: -0.025, hip: 0.085, z: -0.085, upper: 0.045, lower: 0.045, hind: true, beat: 0.5 },
];
const FOX: Habits = { pace: 0.32, range: 7, shy: 3.4, pastimes: [['sit', 9], ['look', 4], ['look', 6]] };
const RUST = '#c9682f';
const CREAM = '#f3e6d2';
const SOOT = '#3a2c2a';

export const fox: Thing<Roaming> = {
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
  start: (seed, at) => settle(seed, at, 'sit'),
  step: (s, senses, dt) => roam(s, FOX, senses, dt),
  where: (s, senses) => onGround(s, FOX, senses, 0.09),
  pose(s, senses): Pose {
    const t = senses.time + s.seed;
    const sit = s.seated;
    const legs = fourLegs(FOX_LEGS, s.gone, s.going, 0.22, 0.02);
    const upper = [...legs.upper];
    const lower = [...legs.lower];
    // sitting: the front legs stand, the back sinks and the hind legs fold under it
    const tip = sit * 0.62;
    const drop = sit * 0.028;
    const body = hinge(0, -drop, -sit * 0.012, -tip);
    for (const k of sit > 0.02 ? [0, 1] : []) { // straight down from the raised shoulder
      const leg = FOX_LEGS[k];
      const [x, y, z] = apply(body, [leg.x, leg.hip, leg.z]);
      const b = bend({ ...leg, x, hip: y, z }, 0, 0);
      [upper[k], lower[k]] = [b.upper, b.lower];
    }
    for (const k of [2, 3]) {
      const x = FOX_LEGS[k].x * (1 + sit * 0.35);
      if (sit > 0.02) {
        upper[k] = stand(x, mix(0.085, 0.05, sit), mix(-0.085, -0.062, sit), 0, 1, mix(0, -1.35, sit));
        lower[k] = stand(x, mix(0.045, 0.043, sit), mix(-0.085, -0.018, sit), 0, 1, mix(0, -0.12, sit));
      }
    }
    const look = Math.sin(t * 0.45) * 0.7 * (1 - s.going) * (1 - s.alert);
    const neck = times(body, hinge(0, 0.132, 0.09, -0.75 + tip * 0.35 + s.going * 0.3));
    const head = times(neck, hinge(0, 0.004, 0.05, 0.75 + tip * 0.65 - s.going * 0.3 + Math.sin(t * 0.8) * 0.05, look));
    const wag = Math.sin((s.gone / 0.22) * TAU) * 0.12 * s.going + Math.sin(t * 0.9) * 0.1;
    const tail = times(body, hinge(0, 0.118, -0.108, mix(-0.32, -0.15, sit) + tip * 0.55, wag + sit * 1.1));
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
      s.tube([x, up, z], [x * 1.09, up + Math.cos(a) * 0.002, z - 0.012], 0.0017, 0, fur(color), 3, false);
    }
  });
}

// ---- mallard: 58 cm long
const DUCKS = [
  { name: 'Drake', body: '#c9c3b8', breast: '#7a4a38', head: '#2f6b4c', bill: '#d9b13c', wing: '#a89f92' },
  { name: 'Duck', body: '#b08a60', breast: '#a07a52', head: '#a88560', bill: '#c78a3f', wing: '#8f6d4a' },
] as const;
export const duck: Thing<Floating> = {
  id: 'duck', name: 'Mallard', group: 'Animals', looks: DUCKS.map((d) => d.name), variants: 1, size: { long: 0.58, high: 0.36 },
  about: (_look, year) => smooth(0.5, 0.25, year.ice), // when the lake freezes they fly to open water
  acts: [['', 'Paddle and dip']],
  recipe(look, seed, level) {
    const c = DUCKS[look];
    return {
      body: make(seed, level, (s) => {
        s.skin([ring(-0.092, 0.036, 0.004, 0.004), ring(-0.07, 0.026, 0.017, 0.013), ring(-0.03, 0.017, 0.032, 0.026), ring(0.015, 0.014,
          0.034, 0.03), ring(0.048, 0.016, 0.025, 0.026), ring(0.064, 0.02, 0.01, 0.012)],
          (t) => fur(t > 0.7 ? c.breast : t < 0.2 ? '#3a3533' : c.body), 14);
        s.level(2, () => { for (const m of [-1, 1]) s.ball([m * 0.028, 0.027, -0.012], [0.009, 0.015, 0.046], fur(c.wing), 9, 6); });
        s.level(3, () => { for (const m of [-1, 1]) s.box([m * 0.036, 0.026, -0.028], [0.003, 0.007, 0.018], { color: '#4358a8', kind: 'metal' }); });
      }),
      head: make(seed, level, (s) => {
        s.tube([0, -0.012, 0], [0, 0.026, 0.006], 0.0125, 0.0105, fur(c.head), 10);
        s.level(2, () => { if (look === 0) s.tube([0, -0.002, 0.001], [0, 0.003, 0.002], 0.0132, 0.013, { color: '#f4efe2' }, 10); });
        s.ball([0, 0.036, 0.01], [0.0145, 0.015, 0.018], fur(c.head), 12, 8);
        s.ball([0, 0.032, 0.036], [0.0075, 0.0034, 0.016], { color: c.bill }, 10, 6);
        eyes(s, 0.0128, 0.04, 0.015, 0.0025);
      }),
    };
  },
  start: (seed, at) => afloat(seed, at, 2.6),
  step: (s) => s,
  where: (s, senses) => drift(s, senses.time).at,
  pose(s, senses): Pose {
    const { dip } = drift(s, senses.time);
    const body: Mat4 = hinge(0, 0, 0, dip * 1.15);
    return { body: [body], head: [times(body, hinge(0, 0.034, 0.05, dip * 1.2, Math.sin(senses.time * 0.6 + s.seed) * 0.4 * (1 - dip)))] };
  },
  joins: {
    animals(site) {
      const d = site.dice('ducks');
      const { map } = site.land;
      for (let k = 0, got = 0; k < 500 && got < 14; k++) {
        const [x, z] = [d.between(-44, 52), d.between(-30, 30)];
        const e = map.lake(x, z);
        if (e > -4 || e < -9 || !site.free(x, z, 1.5)) continue;
        for (let j = 0; j < 2; j++) site.put({ x: x + j * 0.35, z: z + j * 0.2, y: 0.0, look: j, index: got, seed: k * 2 + 1 });
        site.take(x, z, 2);
        got += 2;
      }
    },
  },
};
