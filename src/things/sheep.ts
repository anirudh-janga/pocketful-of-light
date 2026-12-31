import type { Parts, Pose, Senses, Thing } from '../core/thing.ts';
import type { Level, Paint } from '../core/shape.ts';
import { apply, minus, stand, times, unit } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { TAU, mix, smooth } from '../lib/numbers.ts';
import { hinge, limbs, onFoot } from '../abilities/legs.ts';
import type { Leg } from '../abilities/legs.ts';
import { called, onGround, petted, roam, settle } from '../abilities/roam.ts';
import type { Habits } from '../abilities/roam.ts';
import { holds, sag, square, tread } from '../abilities/steps.ts';
import type { Gait, Walking } from '../abilities/steps.ts';
import { about } from '../abilities/year.ts';
import { dice } from '../lib/dice.ts';
import type { Site } from '../world/site.ts';
import { PASTURES } from './cow.ts';
import { blink, eyes, fur, lerp, lid, lids, limb, make } from './creature.ts';
import type { Eyes } from './creature.ts';
import { horn, ringlets } from './sheep-head.ts';
// Sheep of the high Alps, 72 to 78 cm at the shoulder. The Valais Blacknose has a black nose and eyes, black ears, a black
// spot on each knee, black socks and horns that curl: https://valaisblacknosesheepcheshire.co.uk/the-breed-standard/
// Its fleece is drawn as a heap of soft round locks. A lamb is the same, but small, with a large head and long legs.
interface Coat { name: string; wool: string; shade: string; face: string; ear: string; knee: string; sock: string; rim?: string }
const COATS: readonly Coat[] = [
  { name: 'Blacknose', wool: '#f7f0e2', shade: '#ebe0cc', face: '#574a48', ear: '#4b4140', knee: '#4b4140', sock: '#3f3635', rim: '#d3bd9f' },
  { name: 'White', wool: '#fbf6ec', shade: '#efe6d6', face: '#f3d9c6', ear: '#f0cbb8', knee: '#f5e9d8', sock: '#f1dfcb' },
];
const HOOF_BLACK: Paint = { color: '#2f2827' };
const [HIP, UPPER, LOWER, HOOF] = [0.122, 0.055, 0.044, 0.027];
const legAt = (x: number, z: number, hind: boolean, beat: number): Leg => ({ x, hip: HIP, z, upper: UPPER, lower: LOWER, hind, beat });
// they walk as the cow does: a fore foot lands a quarter of a stride after the hind foot on its own side
const LEGS: readonly Leg[] = [
  legAt(0.05, 0.082, false, 0.75), legAt(-0.05, 0.082, false, 0.25), legAt(0.05, -0.092, true, 0), legAt(-0.05, -0.092, true, 0.5),
];
const GAIT: Gait = { legs: LEGS, stride: 0.17, lift: 0.022, down: 0.66, reach: 0.075, quick: 3 };
const EYES: Eyes = { x: 0.0322, y: 0.0115, z: 0.0258, turn: 0.78, r: 0.0126 };
const [MIDDLE, HALF] = [0.186, 0.09]; // how high its body is, and how far its feet are from its middle
const NECK = 0.115;
const COLLAR = 0.062; // how far down its neck the strap is
const STRAP: Paint = { color: '#5a3a2a' };
const BRONZE: Paint = { color: '#b08a4a', kind: 'metal' };

interface Kind { ways: Habits; gait: Gait; /** how much larger its head is than a grown one's */ head: number; woolly: number }
const kind = (size: number, head: number, woolly: number, ways: Omit<Habits, 'size'>): Kind => ({
  head, woolly, ways: { ...ways, size },
  gait: {
    ...GAIT, stride: GAIT.stride * size, lift: GAIT.lift * size, reach: GAIT.reach * size,
    legs: LEGS.map((l) => ({ ...l, x: l.x * size, z: l.z * size })),
  },
});
const GROWN = kind(1, 1, 1, { nimble: 1, round: 0.18, pace: 0.15, range: 4, shy: 2, room: 0.5, pastimes: [['graze', 18], ['graze', 12], ['look', 5]] });
const YOUNG = kind(0.56, 1.32, 0.72, {
  nimble: 2.2, round: 0.12, pace: 0.22, range: 2.6, shy: 1.6, room: 0.34, pastimes: [['look', 4], ['graze', 5], ['look', 3]],
});

function parts({ wool, shade, face, ear, knee, sock, rim }: Coat, { woolly }: Kind, seed: number, level: Level): Parts {
  const ball = (r: number): V3 => [r * 0.96, r * 0.9, r];
  const rings = !rim && woolly === 1; // the white ewes lead, and wear a bell
  return {
    bell: make(seed, level, (s) => {
      if (!rings) return;
      s.tube([0, -0.03, 0], [0, -0.004, 0], 0.0165, 0.0095, BRONZE, 12);
      s.level(2, () => {
        s.tube([0, -0.006, 0], [0, 0.006, 0], 0.003, 0.003, STRAP, 6);
        s.tube([0, -0.032, 0], [0, -0.028, 0], 0.0178, 0.0172, BRONZE, 12);
      });
    }),
    body: make(seed, level, (s) => {
      s.ball([0, MIDDLE, -0.008], [0.088 * mix(0.9, 1, woolly), 0.08, 0.142], fur(shade), 10, 6);
      const d = s.dice('fleece');
      const many = 34;
      const lock = (k: number): void => { // round and round from its back to its belly, so that they lie evenly
        const [up, a] = [1 - ((k + 0.5) / many) * 1.62, k * 2.4 + d.between(-0.2, 0.2)];
        const out = Math.sqrt(1 - up * up);
        const by = d.between(0.84, 0.93);
        const at: V3 = [Math.sin(a) * out * 0.085 * by, MIDDLE + up * 0.076 * by, -0.008 + Math.cos(a) * out * 0.142 * by];
        const [w, h, l] = ball(d.between(0.034, 0.043) * mix(0.62, 1, woolly));
        const hang = 1 + Math.max(0, 0.15 - up) * 0.55 * woolly; // a long fleece hangs in strands at its sides
        s.ball([at[0], at[1] - h * (hang - 1) * 0.5, at[2]], [w, h * hang, l], fur(d.chance(0.75) ? wool : shade), 6, 5);
      };
      for (let k = 0; k < many; k += 2) lock(k);
      s.level(2, () => { for (let k = 1; k < many; k += 2) lock(k); });
    }),
    neck: make(seed, level, (s) => {
      const d = s.dice('neck');
      s.tube([0, 0.02, 0], [0, -NECK, 0], 0.052, 0.036, fur(wool), 8, false);
      if (rings) s.tube([0, -COLLAR - 0.007, 0.002], [0, -COLLAR + 0.007, 0.002], 0.0585, 0.0605, STRAP, 14, false);
      s.level(2, () => {
        for (let k = 0; k < 14; k++) {
          const [a, y] = [k * 2.4, -0.005 - (k / 14) * NECK * 0.85];
          const r = mix(0.045, 0.031, k / 14);
          s.ball([Math.sin(a) * r, y, Math.cos(a) * r], ball(d.between(0.021, 0.027) * mix(0.7, 1, woolly)), fur(d.chance(0.7) ? wool : shade), 7, 5);
        }
      });
    }),
    head: make(seed, level, (s) => {
      s.ball([0, 0.004, 0], [0.043, 0.043, 0.045], fur(rim ? wool : face), 12, 8);
      s.ball([0, -0.0125, 0.03], [0.0315, 0.0275, 0.0345], fur(face), 10, 8); // a round nose
      if (rim) {
        for (const m of [-1, 1]) { // black round each eye, and joined to the nose
          s.ball([m * 0.0238, 0.0085, 0.0175], [0.0192, 0.0215, 0.0208], fur(face), 6, 5);
          s.level(2, () => s.frame(stand(m * EYES.x, EYES.y, EYES.z, m * EYES.turn), () => { // a pale ring, so that its eyes show
            s.tube([0, 0, 0.0035], [0, 0, 0.0078], 0.0139, 0.013, fur(rim), 16);
          }));
        }
      }
      for (const m of [-1, 1]) { // as seen from far off
        s.ball([m * (EYES.x + 0.004), EYES.y, EYES.z + 0.004], [0.0075, 0.0095, 0.0075], { color: '#2a1d1a' }, 6, 4);
      }
      eyes(s, EYES);
      s.level(2, () => {
        const nose: Paint = { color: rim ? '#2f2727' : '#e59f92' };
        s.ball([0, -0.0045, 0.0605], [0.0115, 0.0062, 0.005], nose, 9, 6);
        const smile: Paint = { color: rim ? '#1f1918' : '#b8766b' };
        for (const m of [-1, 1]) s.tube([0, -0.0205, 0.0629], [m * 0.0098, -0.0172, 0.0617], 0.0011, 0.0009, smile, 4, false);
        if (!rim) for (const m of [-1, 1]) s.ball([m * 0.0295, -0.0085, 0.029], [0.0085, 0.0068, 0.009], fur('#eba995'), 8, 5); // cheeks
      });
      const d = s.dice('curls');
      const curls: V3[] = [
        [0, 0.041, 0.021], [-0.021, 0.043, 0.008], [0.021, 0.043, 0.008], [0, 0.05, -0.004], [-0.024, 0.036, -0.018], [0.024, 0.036, -0.018], [0, 0.029, 0.034],
      ];
      for (const at of curls) s.ball(at, ball(d.between(0.0165, 0.0205)), fur(wool), 6, 4); // the wool over its brow
      if (rim) s.level(2, () => ringlets(s, wool, shade));
    }),
    lid: make(seed, level, (s) => lid(s, EYES, fur(rim ? '#5b4e4b' : face))),
    ear: make(seed, level, (s) => {
      s.ball([0, 0.027, 0], [0.0145, 0.031, 0.0068], fur(ear), 8, 6);
      s.level(2, () => s.ball([0, 0.027, 0.003], [0.009, 0.023, 0.0052], fur(rim ? '#7c655f' : '#eeb0a0'), 8, 6));
    }),
    hornLeft: make(seed, level, (s) => { if (rim && woolly === 1) s.level(2, () => horn(s, -1)); }), // a lamb has none yet
    hornRight: make(seed, level, (s) => { if (rim && woolly === 1) s.level(2, () => horn(s, 1)); }),
    tail: make(seed, level, (s) => {
      s.ball([0, -0.018, 0], [0.021, 0.03, 0.019], fur(wool), 8, 6);
      s.ball([0, -0.048, 0.002], [0.017, 0.025, 0.016], fur(wool), 6, 5);
    }),
    upper: make(seed, level, (s) => {
      s.ball([0, -0.014, 0], [0.034, 0.047, 0.037], fur(wool), 8, 5);
      s.level(2, () => {
        s.ball([0, -UPPER * 0.8, 0], [0.026, 0.024, 0.026], fur(wool), 9, 6);
        s.ball([0, -UPPER - 0.002, 0.0075], [0.0165, 0.0145, 0.0175], fur(knee), 9, 6);
      });
    }),
    lower: make(seed, level, (s) => {
      s.tube([0, 0, 0], [0, -LOWER, 0], 0.0195, 0.0165, fur(wool), 8, false);
      s.tube([0, -LOWER * 0.55, 0], [0, -LOWER, 0], 0.0192, 0.018, fur(sock), 8, false);
    }),
    foot: make(seed, level, (s) => {
      s.tube([0, 0.004, 0], [0, -HOOF, 0.002], 0.0178, 0.021, HOOF_BLACK, 9);
      s.level(3, () => s.box([0, -0.014, 0.019], [0.002, 0.026, 0.006], { color: '#191413' })); // split in two
    }),
  };
}

function pose(s: Walking, { ways, gait, head: large }: Kind, senses: Senses): Pose {
  const feet = holds(onGround(s, ways, senses, HALF * ways.size!), s.feet);
  const t = senses.time + s.seed;
  const { joy, going, down, facing } = s;
  const still = 1 - going;
  const own = still * (1 - Math.max(s.alert, joy, down));
  const phase = (s.gone / gait.stride) * TAU;
  const up = Math.abs(Math.sin(phase)) * 0.004 * going + Math.sin(t * 1.6) * 0.001 * still - sag(LEGS, feet, HOOF, GAIT, going);
  const legs = limbs(LEGS.map((l, k) => onFoot(l, [l.x, l.hip + up, l.z], feet[k], HOOF, 0.4)));
  const chew = Math.sin(t * 6.5) * 0.05 * still * (1 - joy);
  const nibble = down * still * Math.max(0, Math.sin(t * 2.2)) * 0.006;
  const look = Math.sin(t * 0.37) * 0.55 * own + facing;
  const high: V3 = [Math.sin(look) * 0.03, 0.284 + up + joy * 0.006 + Math.sin(phase * 2) * 0.004 * going, 0.158 + Math.cos(look) * 0.03];
  const low: V3 = [Math.sin(t * 0.5) * 0.03 * still, 0.068 + nibble, 0.215];
  const at = lerp(high, low, down);
  const sway = Math.sin(t * 2.1) * joy;
  const tilt = Math.sin(t * 0.43) * 0.08 * own + s.alert * 0.16 + sway * 0.14; // its head to one side, when it sees you
  const head = times(hinge(...at, 0, 0), stand(0, 0, 0, look * (1 - down) + sway * 0.08, large, down * 0.75 + chew - joy * 0.2, tilt));
  const flick = (m: number): number => Math.max(0, Math.sin(t * 0.9 + m * 2) - 0.94) * 8 * Math.sin(t * 24);
  const wag = Math.sin(t * 1.3) * 0.12 + Math.sin(t * 13) * 0.42 * joy; // a happy lamb's tail is never still
  const [root, nape]: V3[] = [[0, 0.212 + up, mix(0.095, 0.108, down)], apply(head, [0, -0.004, -0.024])];
  const strap = lerp(root, nape, COLLAR / NECK);
  const along = unit(minus(nape, root));
  const under = unit([along[1] * along[0], along[1] * along[1] - 1, along[1] * along[2]]); // to the lowest place on the strap
  const [bx, by, bz] = strap.map((v, k) => v + under[k] * 0.058);
  const hung = hinge(bx, by, bz, Math.sin(phase) * 0.3 * going + chew, 0, sway * 0.3); // the bell hangs straight down from there
  return {
    body: [stand(0, up, 0)], neck: [limb(root, nape, NECK)], head: [head], bell: [hung],
    ear: [-1, 1].map((m) => times(head, hinge(m * 0.036, 0.0165, -0.012, 0.15, m * 0.2, -m * (1.88 + joy * 0.3 - s.alert * 0.35 + flick(m) * 0.2)))),
    hornLeft: [times(head, stand(-0.034, 0.036, -0.02))], hornRight: [times(head, stand(0.034, 0.036, -0.02))],
    lid: lids(head, EYES, Math.max(blink(t), smooth(0.35, 0.8, joy))), tail: [hinge(0, 0.202 + up, -0.143, 0.16, 0, wag)], ...legs,
  };
}

const [FLOCKS, EWES, LAMBS] = [3, 4, 2];
interface Flock { x: number; z: number; seed: number; ewes: readonly { x: number; z: number }[] }
/** Where the flocks are. The first is a short walk from the station. */
function flocks({ land }: Site): Flock[] {
  const d = dice(1890).part(land.map.id).part('flocks');
  const out: Flock[] = [];
  const [sx, sz] = land.map.station;
  for (let k = 0; k < 6000 && out.length < FLOCKS; k++) {
    const [x, z] = [d.between(-95, 95), d.between(-85, 85)];
    if (!out.length && Math.hypot(x - sx, z - sz) > 38) continue;
    if (!land.quiet(x, z, 4.5) || [...PASTURES, ...out.map((f) => [f.x, f.z])].some(([px, pz]) => Math.hypot(px - x, pz - z) < 18)) continue;
    const first = d.next() * TAU;
    const ewes = Array.from({ length: EWES }, (_, j) => {
      const [a, by] = [first + ((j + d.between(-0.2, 0.2)) / EWES) * TAU, d.between(1.3, 2.6)];
      return { x: x + Math.sin(a) * by, z: z + Math.cos(a) * by };
    });
    out.push({ x, z, seed: out.length * 20 + 1, ewes });
  }
  return out;
}

const shared = (of: Kind) => ({
  about: (_look, year) => about(year, 0, 2), // in a warm barn for the winter, as the cattle are
  group: 'Animals', variants: 1, looks: COATS.map((c) => c.name),
  acts: [['', 'A day on the grass'], ['walk', 'Walk'], ['graze', 'Graze'], ['look', 'Chew and look about'], ['watch', 'Notice you'], ['pet', 'Being petted']],
  recipe: (look, seed, level) => parts(COATS[look], of, seed, level),
  start: (seed, at) => square(settle(seed, at, 'graze'), of.gait),
  step: (s, senses, dt) => tread(s, roam(s, of.ways, senses, dt), of.gait, senses, dt),
  where: (s, senses) => onGround(s, of.ways, senses, HALF * of.ways.size!),
  pose: (s, senses) => pose(s, of, senses),
}) satisfies Partial<Thing<Walking>>;

export const sheep: Thing<Walking> = {
  ...shared(GROWN), id: 'sheep', name: 'Sheep', size: { long: 1.25, high: 1.1 }, solid: 0.2,
  use: { text: () => 'Pet the sheep', act: petted, call: called, near: 1.5, middle: [0, 0.21, 0.04], round: 0.2, over: 0.2 },
  voice: () => ({ calls: 'sheep', loud: 1.1, answers: ['lamb'] }),
  joins: {
    animals(site) {
      for (const { x, z, seed, ewes } of flocks(site)) {
        site.graze(x, z, 6.5); // sheep crop it as short as a lawn
        ewes.forEach((ewe, k) => {
          site.take(ewe.x, ewe.z, 0.5);
          site.put({ ...ewe, look: k % 3 ? 0 : 1, index: k, seed: seed + k });
        });
      }
    },
  },
};
export const lamb: Thing<Walking> = {
  ...shared(YOUNG), id: 'lamb', name: 'Lamb', size: { long: 0.7, high: 0.62 },
  use: { text: () => 'Pet the lamb', act: petted, call: called, near: 1.4, middle: [0, 0.12, 0.02], round: 0.13, over: 0.14 },
  voice: () => ({ calls: 'lamb', loud: 0.85, answers: ['sheep'] }),
  joins: {
    animals(site) { // each close to its mother, and with her coat
      for (const { seed, ewes } of flocks(site)) for (let k = 0; k < LAMBS; k++) {
        site.put({ x: ewes[k].x + 0.45, z: ewes[k].z + 0.35, look: k % 3 ? 0 : 1, index: k, seed: seed + 10 + k });
      }
    },
  },
};
