import type { Senses } from '../core/thing.ts';
import { dice } from '../lib/dice.ts';
import { stand } from '../lib/matrix.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { TAU, clamp, mix, smooth } from '../lib/numbers.ts';
// Going about in hops, for rabbits and hares. Every hop goes from one footprint to the next, and a foot is
// either on the first, on the second, or in the air between them, so that it cannot slide. The
// hind feet push off and move together: https://peerj.com/articles/13611. Pure, as `roam` is.
export type Mood = 'nibble' | 'up' | 'wash' | 'loaf' | 'go' | 'still' | 'pet' | 'follow';
/** Where it sits, and which way. */
export interface Print { x: number; z: number; turn: number }

export interface Hopping {
  mood: Mood;
  /** seconds left in this mood */
  left: number;
  from: Print;
  to: Print;
  /** how far through a hop it is, 0 to 1, and seconds until the next */
  t: number;
  pause: number;
  /** true for a leap straight up, with a twist: rabbits do it when they are happy */
  glad: boolean;
  goal: readonly [x: number, z: number];
  home: readonly [x: number, z: number];
  /** how much it nibbles, sits up, washes, rests, holds still for you and enjoys being petted, 0 to 1 */
  down: number;
  up: number;
  wash: number;
  loaf: number;
  alert: number;
  joy: number;
  /** seconds you have been near: after a while it is used to you, and goes on with its day */
  used: number;
  /** how far its head is turned to you */
  facing: number;
  /** how far it has gone in under the ground, 0 to 1 */
  inside: number;
  hops: number;
  rolls: number;
  seed: number;
}

/** What sets one kind apart from another. */
export interface Ways {
  /** how large it is drawn */
  size: number;
  /** units to a hop, units it strays from home, and how close you may come before it holds still */
  long: number;
  range: number;
  shy: number;
  /** true if it goes under the ground at midday and at night */
  hole: boolean;
}

const [TAKES, LEAPS] = [0.44, 0.62]; // seconds to a hop, and to a leap for joy
const MOST = 0.75; // radians it turns in one hop
const [PETTED, FOND] = [4.5, 22]; // seconds
const CALM = 6; // seconds
const [NEAR, OFF] = [0.8, 1.3]; // it stops this near to you, and comes on when you are this far
const PASTIMES: readonly (readonly [Mood, number])[] = [['nibble', 9], ['nibble', 7], ['up', 3.5], ['wash', 6], ['loaf', 9]];
/** Out in the morning and in the evening, and under the ground for the rest. */
export const about = (hour: number): boolean => (hour > 4.5 && hour < 10.5) || (hour > 16 && hour < 21.5);

export function hopper(seed: number, at: Mat4): Hopping {
  const d = dice(seed);
  const print = { x: at[12], z: at[14], turn: d.next() * TAU };
  return {
    mood: 'nibble', left: d.between(1, 8), from: print, to: print, t: 1, pause: 0, glad: false, goal: [print.x, print.z], home: [print.x, print.z],
    down: 1, up: 0, wash: 0, loaf: 0, alert: 0, joy: 0, used: 0, facing: 0, inside: 0, hops: 0, rolls: 0, seed,
  };
}

const ease = (now: number, goal: number, rate: number, dt: number): number => now + (goal - now) * (1 - Math.exp(-rate * dt));
const veer = (from: number, to: number): number => ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const gap = (p: Print, [x, z]: readonly [number, number]): number => Math.hypot(x - p.x, z - p.z);

function choose(s: Hopping, senses: Senses, ways: Ways): Hopping {
  const d = dice(s.seed).part(s.rolls + 1);
  const n = { ...s, rolls: s.rolls + 1 };
  if (s.mood !== 'go' && d.chance(0.6)) {
    for (let k = 0; k < 8; k++) {
      const [a, r] = [d.next() * TAU, d.between(0.3, 1) * ways.range * (1 - k / 10)];
      const goal = [s.home[0] + Math.sin(a) * r, s.home[1] + Math.cos(a) * r] as const;
      if (senses.dry(...goal) && senses.free(...goal)) return { ...n, mood: 'go', goal, left: 20 };
    }
  }
  const [mood, long] = d.pick(PASTIMES);
  return { ...n, mood, left: long * d.between(0.7, 1.4) };
}

const ROUND = [0, 0.7, -0.7, 1.3, -1.3]; // radians it tries to either side when something is in the way

/** The next footprint on the way to its goal, or null if there is no going on. */
function next(s: Hopping, senses: Senses, ways: Ways): Print | null {
  const { to } = s;
  const d = dice(s.seed).part(`hop ${s.hops}`);
  const off = veer(to.turn, Math.atan2(s.goal[0] - to.x, s.goal[1] - to.z));
  const far = ways.long * (s.mood === 'follow' ? 1.35 : 1) * d.between(0.75, 1.1);
  for (const aside of ROUND) {
    const turn = to.turn + clamp(off + aside, -MOST, MOST);
    const long = Math.min(gap(to, s.goal), far) * smooth(2.4, 0.7, Math.abs(off));
    const print = { x: to.x + Math.sin(turn) * long, z: to.z + Math.cos(turn) * long, turn };
    if (senses.act || gap(print, s.home) < 0.06 || clear(print, to, ways.size, senses)) return print;
  }
  return null;
}
function clear(print: Print, from: Print, size: number, { dry, free, others }: Senses): boolean {
  if (!dry(print.x, print.z) || !free(print.x, print.z)) return false;
  return !others.some((o) => { // somebody sits there, and it is not itself
    const [now, then] = [from, print].map((p) => gap(p, [o[12], o[14]]));
    return then < 0.16 * size && now > 0.02 && then < now;
  });
}

export function hop(s: Hopping, senses: Senses, dt: number, ways: Ways): Hopping {
  let n: Hopping = { ...s, left: s.left - dt, pause: s.pause - dt };
  const { visitor, act } = senses;
  const you = visitor ? gap(n.to, visitor) : Infinity;
  n.used = you < ways.shy ? Math.min(CALM + 20, n.used + dt) : Math.max(0, n.used - dt * 0.5);
  const late = ways.hole && !act && !about(senses.hour) && n.mood !== 'follow' && n.mood !== 'pet';
  if (act) {
    const mood = act === 'hop' ? 'go' : act === 'watch' ? 'still' : act === 'glad' ? 'loaf' : act as Mood;
    if (n.mood !== mood) n = { ...n, mood, left: 9 };
    if (mood === 'go') { // round and round for whoever looks on
      const a = Math.atan2(n.to.x - n.home[0], n.to.z - n.home[1]) + 0.6;
      n.goal = [n.home[0] + Math.sin(a) * 0.8, n.home[1] + Math.cos(a) * 0.8];
    }
  } else if (n.mood === 'pet') {
    if (n.left <= 0) n = { ...n, mood: 'follow', left: FOND, glad: true };
  } else if (n.mood === 'follow') {
    if (n.left <= 0 || !visitor) n = choose(n, senses, ways);
  } else if (late) {
    n = { ...n, mood: 'go', goal: n.home, left: 20 };
  } else if (you < ways.shy && n.used < CALM && n.inside < 0.5) { // it holds quite still, and hopes
    n = { ...n, mood: 'still', left: Math.max(n.mood === 'still' ? n.left : 3, 1) };
  } else if (n.left <= 0) n = choose(n, senses, ways);

  const coming = n.mood === 'follow' && !!visitor && you > (n.t < 1 || n.pause > -0.3 ? NEAR : OFF);
  if (coming) n.goal = visitor!;
  if (n.t < 1) {
    n.t = Math.min(1, n.t + dt / (n.glad ? LEAPS : TAKES));
    if (n.t === 1) n = { ...n, glad: false, from: n.to, hops: n.hops + 1, pause: n.hops % 4 === 3 ? 0.55 : 0.07 };
  } else if (n.pause <= 0 && n.inside < 0.05) {
    if (n.glad || act === 'glad') n = { ...n, glad: true, from: n.to, to: { ...n.to, turn: n.to.turn + 0.6 }, t: 0, pause: act ? 0 : n.pause };
    else if ((n.mood === 'go' && gap(n.to, n.goal) > 0.05) || coming) {
      const to = next(n, senses, ways);
      if (to) n = { ...n, from: n.to, to, t: 0 };
      else if (coming) n.pause = 0.5;
      else n = choose({ ...n, goal: [n.to.x, n.to.z] }, senses, ways);
    } else if (n.mood === 'go') n.left = Math.min(n.left, 0);
  }
  const heeding = visitor && (n.mood === 'still' || n.mood === 'pet' || n.mood === 'follow');
  const toYou = heeding ? veer(n.to.turn, Math.atan2(visitor![0] - n.to.x, visitor![1] - n.to.z)) : 0;
  const sits = n.t === 1 ? 1 : 0;
  const on = (mood: Mood): number => (n.mood === mood ? sits : 0);
  n.facing = ease(n.facing, clamp(toYou, -1, 1), 3, dt);
  n.down = ease(n.down, on('nibble'), 5, dt);
  n.up = ease(n.up, on('up'), 5, dt);
  n.wash = ease(n.wash, on('wash'), 5, dt);
  n.loaf = ease(n.loaf, Math.max(on('loaf'), on('pet')), 4, dt);
  n.alert = ease(n.alert, on('still'), 5, dt);
  n.joy = ease(n.joy, on('pet'), 3, dt);
  n.inside = clamp(n.inside + (late && n.t === 1 && gap(n.to, n.home) < 0.12 ? dt : -dt) * 1.2);
  return n;
}

export const petted = (s: Hopping): Hopping => ({ ...s, mood: 'pet', left: PETTED });
export const called = (s: Hopping): Hopping => (s.mood === 'pet' ? s : { ...s, mood: 'follow', left: FOND });

/** How high a foot is on its way: it comes up smartly, clear of the ground before it goes far. */
const raised = (on: number): number => Math.sqrt(Math.sin(on * Math.PI));

/** How far the forefeet, the hind feet and the body are from the first print to the second, and how high in the air. */
export function stride({ t, glad }: Hopping): { fore: number; hind: number; body: number; lift: number; foreUp: number; hindUp: number } {
  const lift = Math.sin(t * Math.PI);
  if (glad) {
    const [air, on] = [Math.sin(clamp((t - 0.15) / 0.7) * Math.PI), smooth(0.25, 0.75, t)];
    return { fore: on, hind: on, body: on, lift: air, foreUp: air, hindUp: air };
  }
  const [fore, hind] = [smooth(0.05, 0.58, t), smooth(0.32, 0.92, t)];
  return { fore, hind, body: (fore + hind) / 2, lift, foreUp: raised(fore), hindUp: raised(hind) };
}
export const between = ({ from, to }: Hopping, on: number): Print => ({
  x: mix(from.x, to.x, on), z: mix(from.z, to.z, on), turn: mix(from.turn, to.turn, on),
});

/** On the ground, leaning with the slope, and smaller as it goes down its hole. */
export function sitting(s: Hopping, senses: Senses, { size }: Ways): Mat4 {
  const { x, z, turn } = between(s, stride(s).body);
  const half = 0.045 * size;
  const [dx, dz] = [Math.sin(turn) * half, Math.cos(turn) * half];
  const [front, back] = [senses.ground(x + dx, z + dz), senses.ground(x - dx, z - dz)];
  return stand(x, (front + back) / 2 - s.inside * 0.05, z, turn, size * (1 - s.inside * 0.98), -Math.atan2(front - back, half * 2));
}

/** A foot, given where it is beside the middle of its print, as seen from the body that `at` puts down. */
export function footfall(s: Hopping, senses: Senses, at: Mat4, { size: by }: Ways, on: number, print: V3): V3 {
  const { x, z, turn } = between(s, on);
  const [side, up, along] = print.map((v) => v * by);
  const [wx, wz] = [x + Math.cos(turn) * side + Math.sin(turn) * along, z - Math.sin(turn) * side + Math.cos(turn) * along];
  const v = [wx - at[12], senses.ground(wx, wz) + up - at[13], wz - at[14]];
  const size = at[0] ** 2 + at[1] ** 2 + at[2] ** 2;
  const seen = (k: number): number => (v[0] * at[k] + v[1] * at[k + 1] + v[2] * at[k + 2]) / size;
  return [seen(0), seen(4), seen(8)];
}
