import { about, footfall, hop, hopper, petted, sitting, stride } from '../src/abilities/hop.ts';
import { apply, stand } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
import { between, must } from './say.ts';
// Rabbits on a slope: their feet stay where they were put, and they mind the time and you.
const DT = 1 / 60;
const ground = (x: number, z: number): number => x * 0.2 + Math.sin(z) * 0.1;
const senses = {
  hour: 9, season: 1, act: '', others: [], ground, dry: () => true, free: () => true, lake: () => 99, visitor: null as readonly [number, number] | null,
  rail: () => ({ x: 0, y: 0, z: 0, turn: 0, climb: 0, gone: 0, speed: 0 }),
};
let [slid, off, far, fastest, hops, bold] = [0, 0, 0, 0, 0, 0];
const moods = new Set<string>();
for (const seed of [1, 5, 9]) {
  let s = hopper(seed, stand(3, 0, 2));
  let last: { p: V3; down: boolean }[] = [];
  for (let k = 0; k < 180 / DT; k++) {
    s = hop(s, { ...senses, time: k * DT }, DT);
    moods.add(s.mood);
    const at = sitting(s, { ...senses, time: 0 });
    const go = stride(s);
    const feet = ([[go.fore, 0.036], [go.hind, -0.03]] as const).flatMap(([on, along]) => [-1, 1].map((m) => {
      const p = apply(at, footfall(s, { ...senses, time: 0 }, at, on, [m * 0.02, 0, along]));
      off = Math.max(off, Math.abs(p[1] - ground(p[0], p[2])));
      return { p, down: on === 0 || on === 1 };
    }));
    if (last.length) feet.forEach(({ p, down }, i) => { if (down && last[i].down) slid = Math.max(slid, Math.hypot(p[0] - last[i].p[0], p[2] - last[i].p[2])); });
    last = feet;
    far = Math.max(far, Math.hypot(s.to.x - 3, s.to.z - 2));
    fastest = Math.max(fastest, Math.hypot(s.to.x - s.from.x, s.to.z - s.from.z));
    hops = Math.max(hops, s.hops);
  }
  // you come near: it holds still where it is, and never bolts
  for (let k = 0; k < 2 / DT; k++) s = hop(s, { ...senses, time: 0, visitor: [s.to.x + 1.5, s.to.z] }, DT);
  const was = s.to;
  for (let k = 0; k < 3.5 / DT; k++) s = hop(s, { ...senses, time: 0, visitor: [was.x + 1.5, was.z] }, DT);
  bold = Math.max(bold, Math.hypot(s.to.x - was.x, s.to.z - was.z));
  const seen = new Set<string>();
  for (let k = 0; k < 60 / DT; k++) {
    s = hop(s, { ...senses, time: 0, visitor: [was.x + 1.5, was.z] }, DT);
    seen.add(s.mood);
  }
  must('stay there, and it gets used to you and goes on with its day', seen.size >= 4, [...seen].join());
  // petted, it leaps for joy and comes along
  s = petted(s);
  let leapt = false;
  const away = [s.to.x + 4, s.to.z] as const;
  for (let k = 0; k < 24 / DT; k++) {
    s = hop(s, { ...senses, time: 0, visitor: away }, DT);
    leapt ||= s.glad && s.t < 1;
  }
  must('a rabbit that was petted leaps for joy', leapt);
  between('and comes along with you, in units away', Math.hypot(s.to.x - away[0], s.to.z - away[1]), 0.4, 1.5);
  // at noon it goes home and under the ground, and in the evening it is out again
  for (let k = 0; k < 80 / DT; k++) s = hop(s, { ...senses, hour: 12.5, time: 0 }, DT);
  must('at noon it is in its hole', s.inside === 1 && Math.hypot(s.to.x - 3, s.to.z - 2) < 0.15, `${s.inside}`);
  for (let k = 0; k < 3 / DT; k++) s = hop(s, { ...senses, hour: 18, time: 0 }, DT);
  must('in the evening it is out', s.inside === 0);
}
between('a foot on the ground does not slide, in units', slid, 0, 1e-9);
between('and every print is on the ground, on a slope too', off, 0, 1e-9);
between('it keeps near its home, in units', far, 0.5, 2.8);
between('the longest hop, in units', fastest, 0.1, 0.16);
must('it does hop about', hops > 20, `${hops}`);
must('and does everything a rabbit does', ['nibble', 'up', 'wash', 'loaf', 'go'].every((m) => moods.has(m)), [...moods].join());
must('it holds still when you come near', bold === 0, `${bold}`);
must('they are out in the morning and evening', about(7) && about(19) && !about(13) && !about(2));
