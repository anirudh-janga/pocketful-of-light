import type { Parts, Pose, Senses, Thing } from '../core/thing.ts';
import type { Level } from '../core/shape.ts';
import { apply, cross, minus, times, unit } from '../lib/matrix.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { clamp, mix, smooth } from '../lib/numbers.ts';
import { called, footfall, hop, hopper, petted, sitting, stride } from '../abilities/hop.ts';
import type { Hopping } from '../abilities/hop.ts';
import { hinge } from '../abilities/legs.ts';
import { blink, eyes, flow, fur, lid, lids, make, ring } from './creature.ts';
import type { Eyes } from './creature.ts';
// The rabbit, 38 to 50 cm long. The coats are from the photographs in references/wildlife. It is
// drawn round and soft, with a large head, tall ears and a tail like a ball of wool.
interface Coat { name: string; back: string; pale: string; ear: string }
const COATS: readonly Coat[] = [
  { name: 'Fawn', back: '#cf9f6c', pale: '#f6e6cd', ear: '#eeb9a4' },
  { name: 'Grey', back: '#a59b91', pale: '#ece5da', ear: '#e3b3a6' },
  { name: 'Cream', back: '#efe0c2', pale: '#fbf5e8', ear: '#f0bfae' },
];
const EYES: Eyes = { x: 0.0228, y: 0.0165, z: 0.0178, turn: 0.95, r: 0.0088, from: 1 };
const BODY = flow([ring(-0.066, 0.036, 0.004, 0.004), ring(-0.057, 0.038, 0.028, 0.029), ring(-0.034, 0.043, 0.042, 0.042),
  ring(-0.004, 0.045, 0.04, 0.041), ring(0.024, 0.049, 0.031, 0.035), ring(0.04, 0.053, 0.018, 0.022), ring(0.047, 0.055, 0.004, 0.005)]);
const [ARM, SHIN] = [0.036, 0.026]; // how long they are drawn

function rabbitOf({ back, pale, ear }: Coat, seed: number, level: Level): Parts {
  return {
    body: make(seed, level, (s) => {
      s.skin(BODY, (_t, round) => fur(Math.cos(round) < -0.55 ? pale : back), 12);
      s.ball([0, 0.046, -0.068], [0.0165, 0.0165, 0.015], fur(pale), 9, 7);
    }),
    head: make(seed, level, (s) => {
      s.ball([0, 0.012, 0.004], [0.031, 0.029, 0.032], fur(back), 13, 9);
      for (const m of [-1, 1]) s.ball([m * 0.0085, 0.0015, 0.0275], [0.0115, 0.0095, 0.0105], fur(pale), 8, 6); // round cheeks
      s.ball([0, 0.0085, 0.0365], [0.0042, 0.0032, 0.003], { color: '#dd8f8a' }, 7, 5);
      eyes(s, EYES);
      s.level(2, () => {
        for (const m of [-1, 1]) s.ball([m * 0.0215, 0.003, 0.0185], [0.0066, 0.005, 0.0062], fur('#eeb39c'), 8, 5);
        s.ball([0, -0.0085, 0.026], [0.0075, 0.006, 0.0075], fur(pale), 8, 5);
      });
      s.level(3, () => {
        for (const m of [-1, 1]) for (let k = 0; k < 3; k++) {
          s.tube([m * 0.014, 0.003, 0.034], [m * 0.036, -0.003 + k * 0.006, 0.031], 0.0005, 0.0002, { color: '#8d8580' }, 3);
        }
      });
    }),
    lid: make(seed, level, (s) => lid(s, EYES, fur(back))),
    ear: make(seed, level, (s) => {
      s.ball([0, 0.028, 0], [0.012, 0.0325, 0.0062], fur(back), 9, 7);
      s.ball([0, 0.0285, 0.003], [0.0072, 0.0255, 0.0036], fur(ear), 8, 7);
    }),
    haunch: make(seed, level, (s) => s.ball([0, 0, 0], [0.0165, 0.0285, 0.03], fur(back), 10, 8)),
    arm: make(seed, level, (s) => s.tube([0, 0, 0], [0, -ARM, 0], 0.0115, 0.0078, fur(back), 7, false)),
    shin: make(seed, level, (s) => s.tube([0, 0, 0], [0, -SHIN, 0], 0.012, 0.0085, fur(back), 7, false)),
    paw: make(seed, level, (s) => s.ball([0, 0.0066, 0.003], [0.0088, 0.0068, 0.0115], fur(pale), 8, 6)),
    foot: make(seed, level, (s) => s.ball([0, 0.0068, 0.009], [0.0102, 0.007, 0.0235], fur(pale), 9, 6)),
  };
}

/** Lays a limb that is drawn hanging down from one point to another, and makes it reach. */
function limb(a: V3, b: V3, long: number): Mat4 {
  const y = minus(a, b);
  const x = unit(cross(y, [0, 0, 1]));
  const z = unit(cross(x, y));
  return [...x, 0, y[0] / long, y[1] / long, y[2] / long, 0, ...z, 0, ...a, 1];
}
const lerp = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

function pose(s: Hopping, senses: Senses): Pose {
  if (s.inside === 1) return {}; // down its hole
  const t = senses.time + s.seed * 1.7;
  const go = stride(s);
  const loaf = s.loaf * (s.t < 1 ? smooth(0.15, 0, s.t) : 1); // it gets up before it leaves the ground
  const at = sitting(s, senses);
  const rise = Math.max(s.up * 0.95, s.wash * 0.72);
  const high = go.lift * (s.glad ? 0.13 : 0.027);
  const long = s.glad ? 0 : (go.fore - go.hind) * 0.5; // it stretches out in a hop, and gathers itself again
  const nose = s.glad ? -go.lift * 0.35 : Math.sin(s.t * Math.PI * 2) * -0.17;
  const twist = s.glad ? Math.sin(clamp((s.t - 0.2) / 0.6) * Math.PI * 2) * 0.55 : 0; // only while it is in the air
  const breath = Math.sin(t * 2.6) * 0.006 * (1 + loaf);
  const [wide, tall] = [1 + breath + loaf * 0.05, (1 - long * 0.18) * (1 + breath) * (1 - loaf * 0.07)];
  const sway: Mat4 = [wide, 0, 0, 0, 0, tall, 0, 0, 0, 0, 1 + long * 0.42, 0, 0, 0, 0, 1];
  const body = times(times(hinge(0, 0.03 + high - loaf * 0.007, -0.034, nose - rise + s.down * 0.1, twist, twist * 0.5), sway), hinge(0, -0.03, 0.034, 0));
  const munch = Math.sin(t * 14) * 0.035 * s.down + Math.sin(t * 19) * 0.008; // and its nose is never still
  const idle = Math.sin(t * 0.6) * 0.5 * (1 - Math.max(s.down, s.alert, s.joy, s.wash)) * smooth(0, 0.2, Math.abs(s.t - 0.5) - 0.3);
  const neck = lerp(lerp([0, 0.079, 0.04], [0, 0.044, 0.056], s.down), [0, 0.07, 0.043], loaf);
  const set = apply(body, neck);
  const rub = Math.sin(t * 7);
  const head = times(hinge(...set, 0, 0), hinge(0, 0, 0, s.down * 0.42 - s.joy * 0.2 + munch + s.wash * (0.28 + rub * 0.08) + nose * 0.4,
    idle + s.facing + twist, s.wash * rub * 0.16 + s.joy * Math.sin(t * 2.2) * 0.13));
  const flop = 0.16 + s.joy * 1.05 + loaf * 0.4 + go.lift * 0.55 + s.down * 0.25 - s.alert * 0.2;
  const flick = (m: number): number => Math.max(0, Math.sin(t * 0.37 + m * 2) - 0.93) * 4; // now and then one ear turns to listen
  const ears = [-1, 1].map((m) =>
    times(head, hinge(m * 0.0115, 0.034, -0.006, -flop + Math.sin(t * 0.8 + m) * 0.07, 0, -m * (0.13 + s.joy * 0.2 + flick(m)))));
  const lifted = Math.max(s.up, s.wash);
  const paws = [-1, 1].map((m): V3 => {
    const down = footfall(s, senses, at, go.fore, [m * 0.0145, go.foreUp * (s.glad ? 0.115 : 0.028), mix(0.036, 0.029, loaf)]);
    const held = lerp(apply(body, [m * 0.012, 0.036, 0.058]), apply(head, [m * 0.0145, -0.006 + rub * m * 0.009, 0.041]), s.wash);
    return lerp(down, held, lifted);
  });
  const feet = [-1, 1].map((m) => footfall(s, senses, at, go.hind, [m * 0.0275, go.hindUp * (s.glad ? 0.11 : 0.03), -0.03]));
  const haunches = [-1, 1].map((m) => apply(body, [m * 0.0285, 0.0345, -0.033]));
  const kick = s.glad ? go.lift * 1.1 : go.hindUp * 0.16;
  return {
    body: [body], head: [head], ear: ears, lid: lids(head, EYES, Math.max(blink(t), smooth(0.35, 0.8, s.joy), s.wash * 0.85)),
    haunch: haunches.map((h) => hinge(...h, nose - rise * 0.5)),
    shin: haunches.map((h, k) => limb([h[0], h[1] - 0.006, h[2]], [feet[k][0], feet[k][1] + 0.006, feet[k][2]], SHIN)),
    foot: feet.map((f) => hinge(...f, kick)),
    arm: paws.map((p, k) => limb(apply(body, [(k ? 1 : -1) * 0.0165, 0.044, 0.028]), [p[0], p[1] + 0.006, p[2]], ARM)),
    paw: paws.map((p) => hinge(...p, go.foreUp * 0.25 - s.wash * 1.1)),
  };
}

export const rabbit: Thing<Hopping> = {
  id: 'rabbit', name: 'Rabbit', group: 'Animals', variants: 1, looks: COATS.map((c) => c.name), size: { long: 0.42, high: 0.5 },
  acts: [['', 'Out on the grass'], ['hop', 'Hop'], ['nibble', 'Nibble'], ['up', 'Sit up'], ['wash', 'Wash'], ['loaf', 'Rest'],
    ['watch', 'Notice you'], ['pet', 'Being petted'], ['glad', 'Leap for joy']],
  recipe: (look, seed, level) => rabbitOf(COATS[look], seed, level),
  start: (seed, at) => hopper(seed, at),
  step: hop,
  where: sitting,
  pose,
  use: {
    text: (s) => (s.inside > 0.4 ? null : 'Pet the rabbit'), act: petted, call: called, near: 1.4, middle: [0, 0.06, 0], round: 0.1, over: 0.13,
  },
};
