import { dice } from '../lib/dice.ts';
import { TAU, clamp, smooth } from '../lib/numbers.ts';
import type { Point } from '../lib/numbers.ts';
import { stand } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import type { Senses } from '../core/thing.ts';
// Swimming about as a family. The way they go is worked out from the time alone, so each knows
// where the others are without asking: the mother leads, and her young come after her in a line.
// When somebody stands on the shore close by, they all come to see who it is.

/** A loop on the water, not quite round. The family swims it slowly, and dawdles here and there. */
interface Loop { from: number; way: number; wide: number; lobe: number; idle: number }
export interface Swimming {
  x: number; z: number; y: number; turn: number;
  homeX: number; homeZ: number;
  loop: Loop;
  /** 0 leads, 1 keeps beside her, and 2 and on follow in a line */
  place: number;
  speed: number;
  /** how far it has swum: its feet paddle by this */
  gone: number;
  /** seconds it will go on enjoying being petted, and how much it does, 0 to 1 */
  left: number;
  joy: number;
  /** seconds it will go on coming when it was called */
  called: number;
  /** how much it has stopped to look at you, and how far its head is turned to you */
  alert: number;
  facing: number;
  seed: number;
  /** false until it knows what time it is */
  out: boolean;
}

const PACE = 0.16; // units a second, about 0.5 m/s: ducks paddle at a slow walk
const HASTE = 3; // times that, for whoever is left behind
const [DAWDLE, OFTEN] = [6, 0.14]; // they slow almost to a stop, and go on
const [FIRST, APART] = [0.21, 0.115]; // how far behind her the first of the young is, and each one after
const SHALLOW = 0.5; // units from the shore: they come no nearer
const ROOM = 0.105; // units: closer than this they paddle apart
const [SEES, HEARS] = [8, 14]; // units from home

export function swimmer(seed: number, at: Mat4, place: number): Swimming {
  const d = dice(seed);
  return {
    x: at[12], y: at[13], z: at[14], turn: 0, homeX: at[12], homeZ: at[14], place, seed,
    loop: { from: d.next() * TAU, way: d.chance(0.5) ? 1 : -1, wide: d.between(1.6, 2.1), lobe: d.next() * TAU, idle: d.next() * TAU },
    speed: 0, gone: 0, left: 0, joy: 0, called: 0, alert: 0, facing: 0, out: false,
  };
}

/** Where one of them ought to be at this time. */
export function trail({ loop, homeX, homeZ, place, seed }: Swimming, time: number): Point {
  let back = place > 1 ? FIRST + (place - 2) * APART : place * 0.06;
  let aside = place === 1 ? 0.3 : 0;
  if (place > 1) {
    aside = Math.sin(time * 0.9 + place * 2.4) * 0.018;
    if ((place + seed) % 5 === 1) back += place > 5 ? 0.4 * smooth(0.5, 1, Math.sin(time * 0.17 + seed)) : 0; // the last looks at something
  }
  const along = PACE * (time + DAWDLE * Math.sin(time * OFTEN + loop.idle)) - back;
  const a = loop.from + (loop.way * along) / loop.wide;
  const r = loop.wide * (1 + 0.2 * Math.sin(a * 2 + loop.lobe)) + aside;
  return [homeX + Math.sin(a) * r, homeZ + Math.cos(a) * r];
}

/** Side by side before you, just off the shore, the young round their mother. */
function meeting(s: Swimming, you: Point, lake: Senses['lake']): Point {
  const [dx, dz] = [s.homeX - you[0], s.homeZ - you[1]];
  const long = Math.hypot(dx, dz) || 1;
  const [ax, az] = [dx / long, dz / long];
  let out = 0.6;
  for (let k = 0; k < 5; k++) out += Math.max(0, lake(you[0] + ax * out, you[1] + az * out) + SHALLOW);
  const row = s.place < 2 ? s.place * -0.42 : 0.2 + (s.place - 2) * 0.13;
  out += s.place < 2 ? 0.1 : (s.place % 2) * 0.08;
  return [you[0] + ax * out - az * row, you[1] + az * out + ax * row];
}

const ease = (now: number, goal: number, rate: number, dt: number): number => now + (goal - now) * (1 - Math.exp(-rate * dt));
const veer = (from: number, to: number): number => ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

export function swim(s: Swimming, senses: Senses, dt: number): Swimming {
  const { time, visitor: you, lake, act } = senses;
  const n = { ...s, left: act === 'pet' ? 5 : Math.max(0, s.left - dt), called: Math.max(0, s.called - dt) };
  const near = you ? Math.hypot(you[0] - s.homeX, you[1] - s.homeZ) : Infinity;
  const coming = !!you && lake(you[0], you[1]) < 2.4 && near < (n.called > 0 || n.left > 0 ? HEARS : SEES);
  const goal = coming ? meeting(n, you, lake) : trail(n, time);
  let [dx, dz] = [goal[0] - n.x, goal[1] - n.z];
  if (!n.out || (!coming && Math.hypot(dx, dz) > 12)) { // waking: it has been swimming all this while
    const next = trail(n, time + 0.5);
    [n.x, n.z, n.out] = [goal[0], goal[1], true];
    n.turn = Math.atan2(next[0] - goal[0], next[1] - goal[1]);
    [dx, dz] = [0, 0];
  }
  const far = Math.hypot(dx, dz);
  const there = coming && far < 0.12;
  const toYou = you ? veer(n.turn, Math.atan2(you[0] - n.x, you[1] - n.z)) : 0;
  const off = there ? toYou : far > 0.01 ? veer(n.turn, Math.atan2(dx, dz)) : 0;
  const most = (there ? 1.2 : 2.6) * dt;
  n.turn += clamp(off, -most, most);
  const wanted = there ? 0 : clamp(far * 1.4, 0, PACE * HASTE) * smooth(1.9, 0.5, Math.abs(off));
  n.speed = ease(n.speed, wanted, 3, dt);
  n.x += Math.sin(n.turn) * n.speed * dt;
  n.z += Math.cos(n.turn) * n.speed * dt;
  n.gone += n.speed * dt;
  for (const o of senses.others) {
    const [ax, az] = [n.x - o[12], n.z - o[14]];
    const gap = Math.hypot(ax, az);
    if (gap >= ROOM || Math.hypot(s.x - o[12], s.z - o[14]) < 1e-6) continue; // the last is itself
    const by = ((ROOM - gap) * Math.min(1, dt * 7)) / (gap || 1);
    n.x += ax * by;
    n.z += az * by;
  }
  n.alert = ease(n.alert, there || act === 'watch' ? 1 : 0, 3, dt);
  n.joy = ease(n.joy, n.left > 0 ? 1 : 0, 2.6, dt);
  n.facing = ease(n.facing, coming || act ? clamp(toYou, -1.1, 1.1) : 0, 3, dt);
  return n;
}

export const patted = (s: Swimming): Swimming => ({ ...s, left: 5 });
export const hailed = (s: Swimming): Swimming => ({ ...s, called: 20 });

/** On the water, rising and falling a little. */
export const afloat = (s: Swimming): Mat4 => stand(s.x, s.y, s.z, s.turn);
/** How far the water lifts it, and how far it tips its nose. The ripples behind it stay flat. */
export const bob = (s: Swimming, time: number): readonly [lift: number, tip: number] =>
  [Math.sin(time * 1.7 + s.place * 1.3 + s.seed) * 0.005, Math.sin(time * 1.3 + s.place) * 0.02];
