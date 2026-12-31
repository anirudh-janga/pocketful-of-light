import type { Parts, Pose, Senses, Thing } from '../core/thing.ts';
import type { Shaper } from '../core/shape.ts';
import type { Level, Paint, Ring } from '../core/shape.ts';
import { stand, times } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { dice } from '../lib/dice.ts';
import { TAU, smooth, toLine } from '../lib/numbers.ts';
import type { Site } from '../world/site.ts';
import { hinge } from '../abilities/legs.ts';
import { afloat, bob, hailed, patted, swim, swimmer } from '../abilities/swim.ts';
import type { Swimming } from '../abilities/swim.ts';
import { about } from '../abilities/year.ts';
import { blink, eyes, flow, fur, lid, lids, make, ring } from './creature.ts';
import type { Eyes } from './creature.ts';
// Mallards, 58 cm long, and their ducklings. The markings are from the photographs in
// references/wildlife: the drake's green head, white collar and curled tail, the duck's cap, and
// the blue on the wing. The rest is drawn to be loved: a plump body, a large head and a small smile.
const ORANGE: Paint = { color: '#e8934a' };
const WHITE = fur('#fbf6ea');
const BLUE: Paint = { color: '#4a66b4', kind: 'metal' };

/** How one is built, in units. The head is measured from the top of the neck. */
interface Build {
  body: readonly Ring[]; neck: V3; size: number; eyes: Eyes; wing: V3; wingSize: V3; foot: V3; footSize: number; low: number;
}
const BIG: Build = {
  body: [ring(-0.108, 0.058, 0.004, 0.004), ring(-0.09, 0.047, 0.018, 0.012), ring(-0.06, 0.032, 0.041, 0.031), ring(-0.02, 0.022, 0.054, 0.041),
    ring(0.022, 0.022, 0.053, 0.043), ring(0.052, 0.03, 0.038, 0.036), ring(0.066, 0.035, 0.018, 0.019), ring(0.07, 0.036, 0.004, 0.005)],
  neck: [0, 0.052, 0.04], size: 1, eyes: { x: 0.0225, y: 0.0515, z: 0.0285, turn: 0.7, r: 0.0098 },
  wing: [0.044, 0.044, 0.022], wingSize: [0.013, 0.023, 0.05], foot: [0.022, -0.012, -0.012], footSize: 1, low: 0.018,
};
const SMALL: Build = {
  body: [ring(-0.041, 0.027, 0.002, 0.002), ring(-0.034, 0.021, 0.013, 0.012), ring(-0.017, 0.0145, 0.0245, 0.0205), ring(0.004, 0.0135, 0.0255, 0.0215),
    ring(0.022, 0.0165, 0.018, 0.0175), ring(0.03, 0.0185, 0.008, 0.009), ring(0.0325, 0.019, 0.002, 0.002)],
  neck: [0, 0.017, 0.013], size: 0.6, eyes: { x: 0.022, y: 0.049, z: 0.0275, turn: 0.7, r: 0.0112, from: 1 },
  wing: [0.0225, 0.02, 0.006], wingSize: [0.0055, 0.0095, 0.0155], foot: [0.01, -0.004, -0.004], footSize: 0.5, low: 0.008,
};
/** Eyes are placed in the head as it is drawn, and lids in the head as it is held. */
const heldEyes = ({ eyes: e, size }: Build): Eyes => ({ ...e, x: e.x * size, y: e.y * size, z: e.z * size, r: e.r * size });

interface Coat { name: string; body: string; breast: string; rump: string; head: string; cap: string; cheek: string; bill: string; wing: string }
const DRAKE: Coat = { name: 'Drake', body: '#e9e4d8', breast: '#8d5542', rump: '#4a413d', head: '#2f7d58', cap: '#2f7d58', cheek: '#4c9a72',
  bill: '#efc34a', wing: '#cbbfae' };
const MOTHER: Coat = { name: 'Duck', body: '#c79d6e', breast: '#b98a5c', rump: '#a67a50', head: '#d3ac7e', cap: '#8a6241', cheek: '#e2ae8c',
  bill: '#e0914f', wing: '#a4784f' };
const YELLOW: Coat = { name: 'Duckling', body: '#f6d874', breast: '#f9e08a', rump: '#d9b257', head: '#f8dc7c', cap: '#b98d4b', cheek: '#f3b18a',
  bill: '#e79a5c', wing: '#d8ad58' };

function head(s: Shaper, c: Coat, b: Build, young: boolean): void {
  s.tube([0, young ? -0.006 : -0.02, -0.004], [0, 0.03, 0.002], young ? 0.022 : 0.03, 0.0245, fur(c.head), 12, false);
  s.ball([0, 0.045, 0.008], [0.036, 0.036, 0.037], fur(c.head), 16, 11);
  s.ball([0, 0.035, 0.048], [0.0145, 0.0068, 0.0185], { color: c.bill }, 12, 7);
  eyes(s, b.eyes);
  s.level(2, () => {
    s.ball([0, 0.0303, 0.0445], [0.0125, 0.0052, 0.0155], { color: c.bill }, 10, 6);
    if (c.cap !== c.head) s.ball([0, 0.0525, -0.001], [0.0315, 0.0312, 0.0315], fur(c.cap), 14, 8);
    for (const m of [-1, 1]) s.ball([m * 0.0255, 0.0315, 0.0225], [0.0068, 0.0055, 0.0068], fur(c.cheek), 9, 6);
    if (young) for (const [x, z, lean] of [[-0.004, -0.004, -0.4], [0.003, 0, 0.25], [0, -0.01, 0]]) { // a tuft that will not lie down
      s.tube([x, 0.08, z], [x + lean * 0.018, 0.096, z - 0.005], 0.0035, 0, fur(c.head), 6, false);
    }
  });
  s.level(3, () => {
    for (const m of [-1, 1]) {
      s.ball([m * 0.005, 0.0405, 0.052], [0.0014, 0.0011, 0.0019], { color: '#9a5f35' }, 6, 4);
      s.tube([m * 0.0112, 0.0325, 0.0455], [m * 0.0134, 0.0342, 0.0412], 0.001, 0.0008, { color: '#9a5f35' }, 5); // the corner of a smile
    }
  });
}

function bird(c: Coat, b: Build, seed: number, level: Level): Parts {
  const [drake, young] = [c === DRAKE, c === YELLOW];
  return {
    body: make(seed, level, (s) => {
      s.skin(flow(b.body), (t) => fur(t > 0.68 ? c.breast : t < 0.24 ? c.rump : c.body), 16);
      if (young) return;
      s.level(2, () => {
        if (drake) {
          for (const [x, z] of [[-0.006, -0.088], [0.006, -0.092]]) { // two black curls on the tail
            s.tube([x, 0.056, z], [x, 0.076, z - 0.006], 0.0045, 0.0035, fur(c.rump), 6);
            s.tube([x, 0.076, z - 0.006], [x, 0.08, z + 0.006], 0.0035, 0.0015, fur(c.rump), 6);
          }
        }
        s.ball([0, 0.05, -0.095], [0.019, 0.0035, 0.024], drake ? WHITE : fur('#eadcc2'), 9, 5);
      });
    }),
    head: make(seed, level, (s) => {
      s.frame(stand(0, 0, 0, 0, b.size), () => head(s, c, b, young));
      if (drake) s.level(2, () => s.tube([0, -0.003, -0.002], [0, 0.004, -0.0015], 0.0318, 0.0312, WHITE, 14));
    }),
    lid: make(seed, level, (s) => lid(s, heldEyes(b), fur(c.head))),
    wing: make(seed, level, (s) => {
      const [w, h, l] = b.wingSize;
      s.ball([0, -h * 0.35, -l * 0.62], [w, h, l], fur(c.wing), 12, 8);
      if (young) return;
      s.level(2, () => s.ball([0, -h * 0.55, -l * 0.98], [w * 1.06, h * 0.45, l * 0.36], BLUE, 10, 6));
    }),
    foot: make(seed, level, (s) => s.level(2, () => s.frame(stand(0, 0, 0, 0, b.footSize), () => {
      s.tube([0, 0, 0], [0, -0.026, 0], 0.0045, 0.004, ORANGE, 6);
      s.ball([0, -0.028, 0.012], [0.013, 0.0035, 0.018], ORANGE, 8, 5);
    }))),
    wake: make(seed, level, (s) => s.level(2, () => {
      const crest: Paint = { color: '#a3d3de' };
      for (const [start, long, wide] of [[0, 1, 0.012], [0.5, 0.8, 0.008]]) { // two flat ripples a side, curling out as they die away
        const rim = (t: number, out: number): V3 => {
          const half = out * wide * Math.sin((0.08 + t * 0.92) * Math.PI);
          return [0.036 + t * 0.06 + t * t * 0.06 + half, 0, 0.02 - (start + t * long) * 0.2 + half * 0.6];
        };
        for (let k = 0; k < 7; k++) {
          const [up, four] = [Array.from({ length: 4 }, (): V3 => [0, 1, 0]), [rim(k / 7, 1), rim((k + 1) / 7, 1), rim((k + 1) / 7, -1), rim(k / 7, -1)]];
          s.face(four, crest, four[0], up);
          s.face(four.map(([x, y, z]): V3 => [-x, y, z]).reverse(), crest, four[0], up);
        }
      }
    })),
  };
}

/** Head down and tail up, for something good on the bottom: now and then, and only when nobody is by. */
function dabble(s: Swimming, time: number): number {
  const into = (time + s.seed * 7 + s.place * 13) % 34;
  return into < 5 ? Math.sin((into / 5) * Math.PI) ** 0.7 * (1 - s.alert) * (1 - s.joy) * smooth(0.3, 0.12, s.speed) : 0;
}

function held(s: Swimming, { time, act }: Senses, b: Build, young: boolean): Pose {
  const t = time + s.seed + s.place * 1.9;
  const dip = act === 'dabble' ? 1 : young ? 0 : dabble(s, time);
  const quick = young ? 2.6 : 1;
  const paddle = (s.gone / 0.12) * TAU * quick + t * 1.5;
  const wiggle = Math.sin(t * 11) * s.joy; // a duck that is pleased shakes its tail
  const [lift, tip] = bob(s, time);
  const body = hinge(0, lift + dip * 0.01, 0, tip + dip * 1.25, wiggle * 0.12, Math.sin(paddle) * 0.03);
  const nod = Math.sin(paddle * 2) * 0.05 * smooth(0.05, 0.2, s.speed);
  const idle = Math.sin(t * 0.6) * 0.45 * (1 - dip) * (1 - Math.max(s.alert, s.joy));
  const tilt = s.alert * 0.16 * Math.sin(t * 0.5) + s.joy * Math.sin(t * 2.4) * 0.16;
  const neck = hinge(b.neck[0], b.neck[1] + s.alert * 0.005, b.neck[2], dip * 0.9 + nod - s.joy * 0.14, idle + s.facing * (1 - dip), tilt);
  const top = times(body, neck);
  const flap = s.joy * (0.35 + 0.35 * Math.sin(t * 17));
  const way = Math.min(1, s.speed / 0.2) * (1 - dip); // how much of a wake there is: none while standing still
  const [x, y, z] = b.foot;
  return {
    body: [body], head: [top], lid: lids(top, heldEyes(b), Math.max(blink(t), smooth(0.35, 0.8, s.joy))),
    wing: [-1, 1].map((m) => times(body, hinge(m * b.wing[0], b.wing[1], b.wing[2], 0, m * 0.1, m * (0.16 + flap)))),
    foot: [-1, 1].map((m) => times(body, hinge(m * x, y, z, Math.sin(paddle + (m > 0 ? Math.PI : 0)) * 0.6))),
    wake: way > 0.03 ? [stand(0, 0.0015, b.low, 0, (young ? 0.42 : 1) * way)] : [],
  };
}

const FAMILIES = 3;
/** Where each family swims, and how many young it has: in the bays, near enough to the shore to come and see you. */
export function homes({ land }: Site): { x: number; z: number; seed: number; young: number }[] {
  const { map } = land;
  const d = dice(1977).part(map.id).part('duck families');
  const out: ReturnType<typeof homes> = [];
  for (let k = 0; k < 4000 && out.length < FAMILIES; k++) {
    const [x, z] = [d.between(-60, 60), d.between(-40, 40)];
    const shore = map.lake(x, z);
    if (shore > -4.2 || shore < -6 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 24)) continue;
    if (!out.length && Math.hypot(x - map.landmark[0], z - map.landmark[1]) > 32) continue; // the first by the town
    if (map.streams.some((s) => toLine(s.course, x, z).gap < 7)) continue; // out of the current
    out.push({ x, z, seed: 11 + out.length * 6, young: 5 - (out.length % 2) });
  }
  return out;
}

const shared = {
  group: 'Animals', variants: 1, floats: true,
  acts: [['', 'Out for a swim'], ['watch', 'Notice you'], ['pet', 'Being petted']],
  start: (seed, at, index) => swimmer(seed, at, index),
  step: swim,
  where: afloat,
} satisfies Partial<Thing<Swimming>>;

export const duck: Thing<Swimming> = {
  ...shared, id: 'duck', name: 'Mallard', looks: [DRAKE.name, MOTHER.name], size: { long: 0.58, high: 0.36 },
  about: (_look, year) => smooth(0.5, 0.25, year.ice), // when the lake freezes they fly to open water
  acts: [...shared.acts, ['dabble', 'Tail up']],
  recipe: (look, seed, level) => bird(look ? MOTHER : DRAKE, BIG, seed, level),
  pose: (s, senses) => held(s, senses, BIG, false),
  joins: {
    animals(site) {
      for (const { x, z, seed } of homes(site)) for (const index of [0, 1]) site.put({ x, z, y: 0, seed, index, look: 1 - index });
    },
  },
  use: { text: () => 'Pet the duck', act: patted, call: hailed, near: 1.7, middle: [0, 0.07, 0.01], round: 0.12, over: 0.11 },
  voice: (look) => (look ? { calls: 'duck', loud: 0.9, answers: ['duckling', 'duck'] } : null), // only the mother quacks: a drake has no more than a soft rasp
};

export const duckling: Thing<Swimming> = {
  ...shared, id: 'duckling', name: 'Duckling', size: { long: 0.2, high: 0.18 },
  about: (_look, year) => about(year, 0, 1) * smooth(0.5, 0.25, year.ice), // hatched in spring, and grown by autumn
  recipe: (_look, seed, level) => bird(YELLOW, SMALL, seed, level),
  pose: (s, senses) => held(s, senses, SMALL, true),
  joins: {
    animals(site) {
      for (const { x, z, seed, young } of homes(site)) for (let k = 0; k < young; k++) site.put({ x, z, y: 0, seed, index: k + 2 });
    },
  },
  use: { text: () => 'Pet the duckling', act: patted, call: hailed, near: 1.7, middle: [0, 0.03, 0.005], round: 0.07, over: 0.06 },
};
