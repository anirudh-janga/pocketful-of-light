import { CALM } from '../src/core/thing.ts';
import type { Thing } from '../src/core/thing.ts';
import type { Walking } from '../src/abilities/steps.ts';
import { fox } from '../src/things/fox.ts';
import { lamb, sheep } from '../src/things/sheep.ts';
import { called, petted, roam, settle } from '../src/abilities/roam.ts';
import { cow, cowPose } from '../src/things/cow.ts';
import { STILL, apply, stand, times } from '../src/lib/matrix.ts';
import { between, must } from './say.ts';
// A foot that is down stays where it is, whatever the ground, and nobody wanders into the water.
const LANDS = { flat: () => 0, slope: (x: number) => x * 0.3, uneven: (x: number, z: number) => 0.06 * Math.sin(x * 2.1) * Math.cos(z * 1.7) };
const anywhere = { ...CALM, lake: () => 9 };
/** How high the ankle is over the ground, in units, of those with hooves. */
const HOOVES: Readonly<Record<string, number>> = { cow: 0.034, sheep: 0.028, lamb: 0.0157 };
for (const animal of [cow, fox, sheep, lamb] as readonly Thing<Walking>[]) {
  for (const [land, ground] of Object.entries(LANDS)) {
    let n = animal.start!(7, STILL, 1);
    let [slid, off, steps] = [0, 0, 0];
    const go = (seconds: number, act: string, visitor: readonly [number, number] | null = null): void => {
      for (let k = 0; k < seconds * 60; k++) {
        const before = n.feet;
        n = animal.step!(n, { ...anywhere, act, visitor, ground }, 1 / 60);
        n.feet.forEach((f, i) => {
          if (f.air > 0 || before[i].air > 0) return void (steps += Number(f.air === 0));
          slid = Math.max(slid, Number.isNaN(before[i].y) ? 0 : Math.hypot(f.x - before[i].x, f.z - before[i].z));
          off = Math.max(off, Math.abs(f.y - ground(f.x, f.z)));
        });
      }
    };
    go(20, 'walk');
    const who = `${animal.id}, ${land}`;
    must(`${who}: a foot that is down does not move`, slid === 0, `${slid}`);
    must(`${who}: it is down on the ground`, off < 1e-9, `${off}`);
    must(`${who}: it walks with all its feet`, steps > 40, `${steps}`);
    go(8, 'look');
    must(`${who}: when it stops, no foot is left in the air`, n.feet.every((f) => f.air === 0));
    const legs = animal.pose!(n, { ...anywhere, act: 'look', visitor: null, ground });
    const where = animal.where!(n, { ...anywhere, act: 'look', visitor: null, ground });
    const hoof = HOOVES[animal.id];
    if (hoof && legs.foot?.length === 4) {
      const far = legs.foot.map((m, i) => apply(times(where, m), [0, 0, 0]).map((v, k) => v - [n.feet[i].x, n.feet[i].y, n.feet[i].z][k]));
      between(`${who}: its hooves are drawn where its feet are, up to the ankle`, Math.max(...far.map((v) => Math.hypot(...v))), hoof * 0.88, hoof * 1.06);
    }
    steps = 0;
    const [turn, behind] = [n.turn, [n.x - Math.sin(n.turn), n.z - Math.cos(n.turn)] as const];
    n = petted(n);
    go(4, '', behind);
    must(`${who}: turning on the spot, it steps round`, Math.abs(n.turn - turn) > 1 && steps >= 4 && slid === 0, `${n.turn - turn}, ${steps}, ${slid}`);
  }
}

// ---- the fox steps its feet together, sits down on its rump, and gets up again, and nothing jumps
{
  const you = { ...anywhere, ground: () => 0, visitor: [0, 1] as const, act: '' };
  let n = { ...fox.start!(7, STILL, 0), turn: 2.6 };
  n = petted(fox.step!({ ...n, seated: 0, mood: 'look', left: 9 }, { ...you, visitor: null }, 1 / 60));
  let [quickest, deepest, rump, last] = [0, 0, 1, null as readonly number[] | null];
  for (let k = 0; k < 14 * 60; k++) {
    const now = { ...you, time: k / 60, act: k < 9 * 60 ? 'pet' : 'walk' };
    n = fox.step!(n, now, 1 / 60);
    const p = fox.pose!(n, now);
    const tip = apply(p.brush[0], [0, 0, -0.12]);
    if (last) quickest = Math.max(quickest, Math.hypot(...tip.map((v, i) => v - last![i])) * 60);
    last = tip;
    deepest = Math.min(deepest, ...p.lower.map((m) => m[13]));
    if (k === 9 * 60 - 1) rump = apply(p.body[0], [0, 0.08, -0.062])[1];
  }
  must('a fox that is petted turns to you and sits', rump < 0.034, `${rump}`);
  between('its brush sweeps round without a jump, in units a second', quickest, 0.1, 2.4);
  must('its knees stay over the ground', deepest >= 0, `${deepest}`);
  must('and it gets up to walk', n.seated < 0.15 && n.going > 0.5, `${n.seated}, ${n.going}`);
}

const habits = { nimble: 1.6, round: 0.15, pace: 0.3, range: 6, shy: 2, pastimes: [['graze', 5], ['look', 3]] as const };
const senses = { ...CALM, dry: (x: number) => x > -1.5, lake: () => -9 };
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

// ---- a flock keeps apart: nobody walks through anybody
{
  const herd = [0, 1, 2, 3].map((k) => sheep.start!(k + 3, stand(k % 2, 0, k >> 1), k));
  const still = { ...anywhere, ground: () => 0, act: '', visitor: null };
  let [closest, walked] = [Infinity, 0];
  for (let k = 0; k < 600 * 30; k++) {
    const others = herd.map((s) => stand(s.x, 0, s.z));
    herd.forEach((s, i) => { herd[i] = sheep.step!(s, { ...still, others }, 1 / 30); });
    for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) closest = Math.min(closest, Math.hypot(herd[i].x - herd[j].x, herd[i].z - herd[j].z));
  }
  walked = Math.min(...herd.map((s) => s.gone));
  between('sheep keep apart, in units from middle to middle', closest, 0.24, 1);
  must('and still go about', walked > 8, `${walked}`);
}
