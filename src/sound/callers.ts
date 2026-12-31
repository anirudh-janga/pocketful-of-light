import { mix } from '../lib/numbers.ts';
import type { Spot } from './perch.ts';
// Who calls next, who answers, and how far a call carries. Numbers only.
// In a pasture most calls are between a ewe and her lamb: one asks, and after a moment the other answers.
export const SLOT = 2; // seconds that each call has to itself in its recording, the same as in check/cut-sounds.cjs
export const HEARD = 26; // units, 80 metres: nobody further off is chosen
const CLOSE = 5; // units, 15 metres: nearer than this a call grows no louder, so that none makes you jump
const [SOON, LATE] = [14, 40]; // seconds of quiet between one call and the next
const WAIT = [0.5, 1.4] as const; // seconds until the other one answers

/** The voice of a thing: which recording, how loud it is close by, and whom it answers. */
export interface Voice { calls: string; loud: number; answers: readonly string[]; /** the strokes of what is only heard when you ring it */ rung?: Strokes }
type Strokes = readonly (readonly [after: number, hard: number])[];
/** One of those who are out in the valley just now. `voice` is null if it never calls. */
export interface Caller extends Spot { id: string; voice: Voice | null }
export type Calling = Caller & { voice: Voice };

const far = (s: Spot, you: Spot): number => Math.hypot(s.x - you.x, s.y - you.y, s.z - you.z);
const calls = (c: Caller): c is Calling => c.voice !== null && !c.voice.rung;

/** Somebody near enough to be heard, or null. `roll` is from 0 to 1. */
export function whoCalls(all: readonly Caller[], you: Spot, roll: number): Calling | null {
  const near = all.filter(calls).filter((c) => far(c, you) < HEARD);
  return near[Math.floor(roll * near.length)] ?? null;
}

/** The nearest that answers to this one: its mother, or her young. */
export function whoAnswers(all: readonly Caller[], to: Caller): Calling | null {
  const near = all.filter(calls).filter((c) => c.voice.answers.includes(to.id) && far(c, to) > 0.01 && far(c, to) < HEARD);
  return near.length ? near.reduce((a, b) => (far(b, to) < far(a, to) ? b : a)) : null;
}

/** How loud it is where you stand: half as loud from twice as far. */
export const carries = (c: Calling, you: Spot): number => c.voice.loud * Math.min(1, CLOSE / far(c, you));

const BELL = 7; // units, 20 metres: a bell carries much further, and is no louder than this below its own tower
/** How loud a bell is where you stand. */
export const tolls = (c: Caller, you: Spot): number => (c.voice?.loud ?? 0) * Math.min(1, BELL / far(c, you));

export const quiet = (roll: number): number => mix(SOON, LATE, roll);
export const wait = (roll: number): number => mix(WAIT[0], WAIT[1], roll);

/** Which call of `many` comes next: any but the last one. */
export const another = (many: number, last: number, roll: number): number =>
  (many < 2 ? 0 : last < 0 ? Math.floor(roll * many) : (last + 1 + Math.floor(roll * (many - 1))) % many);
