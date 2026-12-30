import { fourLegs } from '../src/abilities/legs.ts';
import type { Leg } from '../src/abilities/legs.ts';
import { called, petted, roam, settle } from '../src/abilities/roam.ts';
import { cowPose } from '../src/things/cow.ts';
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
  lake: () => -9, others: [], rail: () => ({ x: 0, y: 0, z: 0, turn: 0, climb: 0, gone: 0, speed: 0 }),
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

// ---- petting: it enjoys it, comes along for a while, and then goes home
const you = (x: number, z: number) => ({ ...senses, dry: () => true, visitor: [x, z] as const });
const run = (from: typeof s, seconds: number, at: readonly [number, number]) => {
  let n = from;
  for (let k = 0; k < seconds * 20; k++) n = roam(n, habits, you(...at), 0.05);
  return n;
};
const calm = { ...settle(5, STILL, 'graze'), turn: 0 };
const happy = run(petted(calm), 2, [1, 1]);
must('it enjoys being petted', happy.mood === 'pet' && happy.joy > 0.9 && happy.down < 0.1, JSON.stringify(happy));
must('it turns its head to you, to the side you are on', Math.abs(happy.facing - Math.PI / 4) < 0.05, `${happy.facing}`);
must('it does not walk off meanwhile', Math.hypot(happy.x, happy.z) < 0.05);
must('another stroke makes it last', petted(happy).left > happy.left);
const behind = run(petted(calm), 4, [0.1, -1.2]);
must('it steps round if you are behind it', Math.abs(behind.turn) > 1.5, `${behind.turn}`);
const with3 = run(petted(calm), 16, [0, 5]);
between('it comes along, and leaves you room', Math.hypot(with3.x, with3.z - 5), 0.9, 1.95);
let after = run(petted(calm), 60, [0, 5]);
for (let k = 0; k < 4000; k++) after = roam(after, habits, { ...senses, dry: () => true }, 0.05);
must('it goes home again', Math.hypot(after.x, after.z) < habits.range + 1.5 && after.joy < 0.01);
let shore = petted(calm);
for (let k = 0; k < 600; k++) shore = roam(shore, habits, { ...you(-6, 0), dry: senses.dry }, 0.05);
must('it does not follow you into the water', shore.x > -1.6, `${shore.x}`);
must('a call brings it over, and a petted one stays', called(calm).mood === 'follow' && called(happy).mood === 'pet');
let fastest = 0;
for (let n = petted(calm), k = 0, last = cowPose(0, n).head[0]; k < 240; k++) {
  n = roam(n, habits, you(1, 1), 1 / 60);
  const now = cowPose(k / 60, n).head[0];
  fastest = Math.max(fastest, Math.hypot(now[12] - last[12], now[13] - last[13], now[14] - last[14]) * 60);
  last = now;
}
between('nothing jumps: her head moves at an easy speed, in units a second', fastest, 0.02, 0.8);
