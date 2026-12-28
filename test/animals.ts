import { fourLegs } from '../src/abilities/legs.ts';
import type { Leg } from '../src/abilities/legs.ts';
import { roam, settle } from '../src/abilities/roam.ts';
import { STILL, apply } from '../src/lib/matrix.ts';
import { between, must } from './say.ts';
// A foot that is down stays where it is, and nobody wanders into the water.
const legs: Leg[] = [0, 0.25, 0.5, 0.75].map((beat, k) => (
  { x: 0, hip: 0.27, z: k < 2 ? 0.2 : -0.2, upper: 0.14, lower: 0.14, hind: k > 1, beat }));
const STEP = 0.002;
const foot = (gone: number, k: number) => {
  const [, y, z] = apply(fourLegs(legs, gone, 1, 0.36, 0.035).lower[k], [0, -0.14, 0]);
  return { y, z: z + gone };
};
let slid = 0;
for (let gone = 0; gone < 2; gone += STEP) {
  for (let k = 0; k < 4; k++) {
    const [a, b] = [foot(gone, k), foot(gone + STEP, k)];
    if (a.y < 0.0005 && b.y < 0.0005) slid = Math.max(slid, Math.abs(b.z - a.z) / STEP);
  }
}
between('a foot on the ground slides, as a share of the walk', slid, 0, 0.05);

const habits = { pace: 0.3, range: 6, shy: 2, pastimes: [['graze', 5], ['look', 3]] as const };
const senses = {
  time: 0, hour: 11, visitor: null, act: '', ground: () => 0, dry: (x: number) => x > -1.5,
  rail: () => ({ x: 0, y: 0, z: 0, turn: 0, climb: 0, gone: 0, speed: 0 }),
};
let s = settle(5, STILL, 'graze');
let furthest = 0;
let wet = 0;
for (let k = 0; k < 40000; k++) {
  s = roam(s, habits, senses, 0.05);
  furthest = Math.max(furthest, Math.hypot(s.x, s.z));
  wet = Math.min(wet, s.x);
}
must('it goes for walks', s.gone > 20, `${s.gone.toFixed(1)}`);
must('it stays near home', furthest < habits.range + 1.5, `${furthest.toFixed(1)}`);
must('it keeps out of the water', wet > -2.2, `${wet.toFixed(1)}`);
const seen = roam(s, habits, { ...senses, visitor: [s.x, s.z + 1] }, 0.05);
must('it notices you', seen.mood === 'watch');
