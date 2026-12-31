import { afloat, swim, swimmer, trail } from '../src/abilities/swim.ts';
import { stand } from '../src/lib/matrix.ts';
import { between, must } from './say.ts';
// A duck family on a pond 6 units across: they keep in line, keep to the water, and come when you do.
const lake = (x: number, z: number): number => Math.hypot(x, z) - 6;
const senses = {
  hour: 11, season: 1, act: '', others: [], ground: () => 0, dry: () => false, free: () => true, lake,
  rail: () => ({ x: 0, y: 0, z: 0, turn: 0, climb: 0, gone: 0, speed: 0 }),
};
const DT = 1 / 30;
let [close, shallow, late, quick, turned, apart] = [Infinity, -Infinity, 0, 0, 0, 0];
let [met, left] = [0, Infinity];
for (const seed of [1, 3, 8, 12]) {
  let all = Array.from({ length: 7 }, (_, place) => swimmer(seed, stand(1.4, 0, 0), place));
  for (let k = 0; k < 240 / DT; k++) {
    const time = 400 + k * DT;
    const you = time > 460 && time < 520 ? [6.2, 0.5] as const : time > 560 && time < 600 ? [1, 6.3] as const : null;
    const before = all;
    const others = all.map((s) => afloat(s));
    all = all.map((s) => swim(s, { ...senses, time, others, visitor: you }, DT));
    if (k === 0) continue;
    all.forEach((s, i) => {
      quick = Math.max(quick, Math.hypot(s.x - before[i].x, s.z - before[i].z) / DT);
      turned = Math.max(turned, Math.abs(s.turn - before[i].turn) / DT);
      shallow = Math.max(shallow, lake(s.x, s.z));
      for (const o of all.slice(0, i)) close = Math.min(close, Math.hypot(s.x - o.x, s.z - o.z));
    });
    if (time < 455) for (const s of all) {
      const [x, z] = trail(s, time);
      late = Math.max(late, Math.hypot(s.x - x, s.z - z));
    }
    if (time < 455) apart = Math.max(apart, Math.hypot(all[2].x - all[0].x, all[2].z - all[0].z));
    if (you && (time > 595 || (time > 515 && time < 520))) met = Math.max(met, ...all.map((s) => Math.hypot(s.x - you[0], s.z - you[1])));
  }
  left = Math.min(left, ...all.map((s) => Math.hypot(s.x - 6.2, s.z)));
}
between('nobody swims through another: the least room between two, in units', close, 0.045, 0.2);
must('they keep out of the shallows', shallow < -0.3, `${shallow}`);
between('how far one falls behind where it should be', late, 0, 0.3);
between('the first duckling keeps close to its mother', apart, 0.1, 0.4);
between('none is faster than a duck can paddle, in units a second', quick, 0.15, 0.6);
between('none spins round, in radians a second', turned, 0, 2.7);
between('they all come to you at the shore', met, 0.5, 1.9);
must('and go back to their swim', left > 1);
