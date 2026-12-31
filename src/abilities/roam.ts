import { dice } from '../lib/dice.ts';
import { TAU, clamp, smooth } from '../lib/numbers.ts';
import { stand } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import type { Senses } from '../core/thing.ts';
// Going about on land, for anything with legs. A small state machine: it is always in
// one mood, and each mood ends by choosing the next. Pure: it only reads what it senses.
export type Mood = 'walk' | 'graze' | 'look' | 'sit' | 'watch' | 'pet' | 'follow';

export interface Roaming {
  mood: Mood;
  /** seconds left in this mood, and how far into it, 0 to 1 */
  left: number;
  x: number;
  z: number;
  turn: number;
  /** where it is going, and where its home is */
  toX: number;
  toZ: number;
  homeX: number;
  homeZ: number;
  /** how far its feet have carried it, on and round: they step by this */
  gone: number;
  /** how much it is walking, grazing, sitting or watching, 0 to 1, easing between moods */
  going: number;
  down: number;
  seated: number;
  alert: number;
  /** how much it is enjoying being petted, 0 to 1 */
  joy: number;
  /** how far its head is turned towards you, in radians; to its left is more */
  facing: number;
  rolls: number;
  seed: number;
}

export interface Habits {
  /** units a second */
  pace: number;
  /** how far from home it strays */
  range: number;
  /** what it does between walks, and about how long */
  pastimes: readonly (readonly [Mood, number])[];
  /** how close you may come before it looks up */
  shy: number;
  /** how fast it turns, in radians a second, and how far its feet step for each radian, in units */
  nimble: number;
  round: number;
  /** units it keeps between itself and the others. Without this, it does not mind them */
  room?: number;
  /** true if it sits down to be petted */
  sits?: boolean;
  /** how large it is drawn */
  size?: number;
}

export function settle(seed: number, at: Mat4, first: Mood): Roaming {
  const d = dice(seed);
  const turn = d.next() * TAU;
  const [x, z] = [at[12], at[14]];
  return {
    mood: first, left: d.between(1, 9), x, z, turn, toX: x, toZ: z, homeX: x, homeZ: z, gone: d.next() * 5, going: 0,
    down: first === 'graze' ? 1 : 0, seated: first === 'sit' ? 1 : 0, alert: 0, joy: 0, facing: 0, rolls: 0, seed,
  };
}

const ease = (now: number, goal: number, rate: number, dt: number): number => now + (goal - now) * (1 - Math.exp(-rate * dt));
const veer = (from: number, to: number): number => ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

function choose(s: Roaming, h: Habits, senses: Senses): Roaming {
  const d = dice(s.seed).part(s.rolls + 1);
  const next = { ...s, rolls: s.rolls + 1 };
  if (s.mood === 'walk' || d.chance(0.35)) {
    const [mood, long] = d.pick(h.pastimes);
    return { ...next, mood, left: long * d.between(0.6, 1.5) };
  }
  for (let k = 0; k < 8; k++) {
    const [a, r] = [d.next() * TAU, Math.sqrt(d.next()) * h.range];
    const [x, z] = [s.homeX + Math.sin(a) * r, s.homeZ + Math.cos(a) * r];
    const clear = [0.25, 0.5, 0.75, 1].every((t) => senses.dry(s.x + (x - s.x) * t, s.z + (z - s.z) * t));
    if (clear) return { ...next, mood: 'walk', toX: x, toZ: z, left: 60 };
  }
  return { ...next, mood: h.pastimes[0][0], left: 4 };
}

const PETTED = 5; // seconds it enjoys one stroke
const FOND = 24; // seconds it stays by you afterwards
const [NEAR, OFF] = [1.25, 1.9]; // it stops this near to you, and sets off again when you are this far
const NECK = 1; // radians it can turn its head to either side

/** You stroke it. Again while it still enjoys it, and it goes on for longer. */
export const petted = <S extends Roaming>(s: S): S => ({ ...s, mood: 'pet', left: PETTED });
/** You call it over from a little way off. */
export const called = <S extends Roaming>(s: S): S => (s.mood === 'pet' ? s : { ...s, mood: 'follow', left: FOND });

/** Coming along with you: it goes to you, and stops while there is still room between you. */
function along(s: Roaming, senses: Senses, away: number): boolean {
  const { visitor } = senses;
  if (s.mood !== 'follow' || !visitor || away < (s.going > 0.3 ? NEAR : OFF)) return false;
  const turn = Math.atan2(visitor[0] - s.x, visitor[1] - s.z);
  return senses.dry(s.x + Math.sin(turn) * 0.5, s.z + Math.cos(turn) * 0.5);
}

/** Somebody else stands close before it, on its way. */
function blocked(s: Roaming, { room = 0 }: Habits, { others }: Senses): boolean {
  const way = Math.atan2(s.toX - s.x, s.toZ - s.z);
  return room > 0 && others.some((o) => {
    const [dx, dz] = [o[12] - s.x, o[14] - s.z];
    const far = Math.hypot(dx, dz);
    return far > 0.02 && far < room && dx * Math.sin(way) + dz * Math.cos(way) > far * 0.35; // the nearest of all is itself
  });
}

export function roam(s: Roaming, h: Habits, senses: Senses, dt: number): Roaming {
  let n: Roaming = { ...s, left: s.left - dt };
  const you = senses.visitor ? Math.hypot(senses.visitor[0] - s.x, senses.visitor[1] - s.z) : Infinity;
  const asked = senses.act as Mood | '';
  if (asked) {
    if (n.mood !== asked) n = { ...n, mood: asked, left: 9 };
    if (asked === 'walk' && Math.hypot(n.toX - n.x, n.toZ - n.z) < 0.3) { // round and round for whoever looks on
      const a = Math.atan2(n.x - n.homeX, n.z - n.homeZ) + 0.7;
      n = { ...n, toX: n.homeX + Math.sin(a) * h.range * 0.4, toZ: n.homeZ + Math.cos(a) * h.range * 0.4 };
    }
  } else if (n.mood === 'pet') {
    if (n.left <= 0) n = { ...n, mood: 'follow', left: FOND }; // it has taken to you
  } else if (n.mood === 'follow') {
    if (n.left <= 0 || !senses.visitor) n = choose(n, h, senses);
  } else if (you < h.shy && n.mood !== 'watch') n = { ...n, mood: 'watch', left: 3 };
  else if (n.mood === 'watch' && you < h.shy * 1.3) n = { ...n, left: Math.max(n.left, 1) };
  else if (n.left <= 0) n = choose(n, h, senses);

  const coming = along(n, senses, you);
  if (coming) [n.toX, n.toZ] = senses.visitor!;
  const stopped = (n.mood === 'walk' || coming) && !asked && blocked(n, h, senses);
  if (stopped && n.mood === 'walk') n.left = Math.min(n.left, 0); // and next time it goes another way
  const walking = (n.mood === 'walk' || coming) && !stopped;
  const heeding = senses.visitor && (n.mood === 'watch' || n.mood === 'pet' || n.mood === 'follow');
  const toYou = heeding ? veer(n.turn, Math.atan2(senses.visitor![0] - n.x, senses.visitor![1] - n.z)) : 0;
  // you are behind it, so it steps round to see you, and does not stop until it can look at you with ease
  const round = n.mood === 'pet' && Math.abs(toYou) > (n.going > 0.2 ? NECK * 0.6 : NECK);
  n.facing = ease(n.facing, clamp(toYou, -NECK, NECK), 3, dt);
  n.joy = ease(n.joy, n.mood === 'pet' ? 1 : 0, 2.6, dt);
  n.going = ease(n.going, walking && n.seated < 0.15 ? 1 : 0, 3, dt); // it gets up first
  n.down = ease(n.down, n.mood === 'graze' ? 1 : 0, 2, dt);
  n.seated = ease(n.seated, n.mood === 'sit' || (h.sits && n.mood === 'pet' && !round && n.going < 0.1) ? 1 : 0, 2.4, dt);
  n.alert = ease(n.alert, n.mood === 'watch' ? 1 : n.mood === 'follow' ? 0.5 : 0, 4, dt);
  const [dx, dz] = [n.toX - n.x, n.toZ - n.z];
  if (walking) {
    const by = clamp(veer(n.turn, Math.atan2(dx, dz)), -h.nimble * dt, h.nimble * dt) * n.going;
    n.turn += by;
    n.gone += Math.abs(by) * h.round;
    if (n.mood === 'walk' && !asked && Math.hypot(dx, dz) < 0.25) n.left = 0;
  } else if (round && n.seated < 0.15) {
    const by = Math.sign(toYou) * Math.min(0.7, h.nimble) * dt;
    n.turn += by;
    n.gone += Math.abs(by) * h.round;
    n.going = ease(n.going, 0.5, 6, dt);
  }
  const facing = walking ? smooth(1.6, 0.4, Math.abs(veer(n.turn, Math.atan2(dx, dz)))) : 1;
  const step = h.pace * (coming ? 1.7 : 1) * n.going * facing * (1 - n.seated) * dt;
  n.x += Math.sin(n.turn) * step;
  n.z += Math.cos(n.turn) * step;
  n.gone += step;
  return n;
}

/** On the ground, leaning with the slope: all the way up or down it, and in part to the side, as legs make up for the rest. */
export function onGround(s: Roaming, h: Habits, { ground }: Senses, half: number): Mat4 {
  const [dx, dz] = [Math.sin(s.turn) * half, Math.cos(s.turn) * half];
  const [front, back] = [ground(s.x + dx, s.z + dz), ground(s.x - dx, s.z - dz)];
  const side = half / 2;
  const across = ground(s.x + dz / 2, s.z - dx / 2) - ground(s.x - dz / 2, s.z + dx / 2);
  return stand(s.x, (front + back) / 2, s.z, s.turn, h.size ?? 1, -Math.atan2(front - back, half * 2), Math.atan2(across, side * 2) * 0.7);
}
