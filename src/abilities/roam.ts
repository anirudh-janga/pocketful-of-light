import { dice } from '../lib/dice.ts';
import { TAU, clamp, smooth } from '../lib/numbers.ts';
import { stand } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import type { Senses } from '../core/thing.ts';
// Going about on land, for anything with legs. A small state machine: it is always in
// one mood, and each mood ends by choosing the next. Pure: it only reads what it senses.
export type Mood = 'walk' | 'graze' | 'look' | 'sit' | 'watch';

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
  /** how far its feet have carried it: legs go by this, so they never slide */
  gone: number;
  /** how much it is walking, grazing, sitting or watching, 0 to 1, easing between moods */
  going: number;
  down: number;
  seated: number;
  alert: number;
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
  /** how large it is drawn */
  size?: number;
}

export function settle(seed: number, at: Mat4, first: Mood): Roaming {
  const d = dice(seed);
  const turn = d.next() * TAU;
  const [x, z] = [at[12], at[14]];
  return {
    mood: first, left: d.between(1, 9), x, z, turn, toX: x, toZ: z, homeX: x, homeZ: z, gone: d.next() * 5, going: 0,
    down: first === 'graze' ? 1 : 0, seated: first === 'sit' ? 1 : 0, alert: 0, rolls: 0, seed,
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
  } else if (you < h.shy && n.mood !== 'watch') n = { ...n, mood: 'watch', left: 3 };
  else if (n.mood === 'watch' && you < h.shy * 1.3) n = { ...n, left: Math.max(n.left, 1) };
  else if (n.left <= 0) n = choose(n, h, senses);

  const walking = n.mood === 'walk';
  n.going = ease(n.going, walking ? 1 : 0, 3, dt);
  n.down = ease(n.down, n.mood === 'graze' ? 1 : 0, 2, dt);
  n.seated = ease(n.seated, n.mood === 'sit' ? 1 : 0, 2.4, dt);
  n.alert = ease(n.alert, n.mood === 'watch' ? 1 : 0, 4, dt);
  const [dx, dz] = [n.toX - n.x, n.toZ - n.z];
  if (walking) {
    n.turn += clamp(veer(n.turn, Math.atan2(dx, dz)), -1.6 * dt, 1.6 * dt);
    if (!asked && Math.hypot(dx, dz) < 0.25) n.left = 0;
  }
  const facing = walking ? smooth(1.6, 0.4, Math.abs(veer(n.turn, Math.atan2(dx, dz)))) : 1;
  const step = h.pace * n.going * facing * (1 - n.seated) * dt;
  n.x += Math.sin(n.turn) * step;
  n.z += Math.cos(n.turn) * step;
  n.gone += step;
  return n;
}

/** On the ground, leaning with the slope. */
export function onGround(s: Roaming, h: Habits, senses: Senses, half: number): Mat4 {
  const [dx, dz] = [Math.sin(s.turn) * half, Math.cos(s.turn) * half];
  const [front, back] = [senses.ground(s.x + dx, s.z + dz), senses.ground(s.x - dx, s.z - dz)];
  return stand(s.x, (front + back) / 2, s.z, s.turn, h.size ?? 1, -Math.atan2(front - back, half * 2));
}
