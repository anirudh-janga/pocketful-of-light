import { about, footfall, hop, hopper, petted, sitting, stride } from '../src/abilities/hop.ts';
import { WAYS as HARE, hare } from '../src/things/hare.ts';
import { WAYS as RABBIT, rabbit } from '../src/things/rabbit.ts';
import { apply, stand } from '../src/lib/matrix.ts';
import type { Mat4, V3 } from '../src/lib/matrix.ts';
import { between, must } from './say.ts';
// Rabbits and hares on a slope: their feet stay where they were put, and they mind the time and you.
const DT = 1 / 60;
const ground = (x: number, z: number): number => x * 0.2 + Math.sin(z) * 0.1;
const senses = {
  hour: 9, season: 1, act: '', others: [], ground, dry: () => true, free: () => true, lake: () => 99, visitor: null as readonly [number, number] | null,
  rail: () => ({ x: 0, y: 0, z: 0, turn: 0, climb: 0, gone: 0, speed: 0 }),
};
for (const [{ id: who, start, pose }, ways] of [[rabbit, RABBIT], [hare, HARE]] as const) {
  let [slid, off, far, fastest, hops, bold] = [0, 0, 0, 0, 0, 0];
  const moods = new Set<string>();
  for (const seed of [1, 5, 9]) {
    let s = hopper(seed, stand(3, 0, 2));
    let last: { p: V3; down: boolean }[] = [];
    for (let k = 0; k < 180 / DT; k++) {
      s = hop(s, { ...senses, time: k * DT }, DT, ways);
      moods.add(s.mood);
      const at = sitting(s, { ...senses, time: 0 }, ways);
      const go = stride(s);
      const feet = ([[go.fore, 0.036], [go.hind, -0.03]] as const).flatMap(([on, along]) => [-1, 1].map((m) => {
        const p = apply(at, footfall(s, { ...senses, time: 0 }, at, ways, on, [m * 0.02, 0, along]));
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
    for (let k = 0; k < 2 / DT; k++) s = hop(s, { ...senses, time: 0, visitor: [s.to.x + 1.5, s.to.z] }, DT, ways);
    const was = s.to;
    for (let k = 0; k < 3.5 / DT; k++) s = hop(s, { ...senses, time: 0, visitor: [was.x + 1.5, was.z] }, DT, ways);
    bold = Math.max(bold, Math.hypot(s.to.x - was.x, s.to.z - was.z));
    const seen = new Set<string>();
    for (let k = 0; k < 60 / DT; k++) {
      s = hop(s, { ...senses, time: 0, visitor: [was.x + 1.5, was.z] }, DT, ways);
      seen.add(s.mood);
    }
    must(`${who}: stay there, and it gets used to you and goes on with its day`, seen.size >= 4, [...seen].join());
    // petted, it leaps for joy and comes along
    s = petted(s);
    let leapt = false;
    const away = [s.to.x + 4, s.to.z] as const;
    for (let k = 0; k < 24 / DT; k++) {
      s = hop(s, { ...senses, time: 0, visitor: away }, DT, ways);
      leapt ||= s.glad && s.t < 1;
    }
    must(`${who}: petted, it leaps for joy`, leapt);
    between(`${who}: and comes along with you, in units away`, Math.hypot(s.to.x - away[0], s.to.z - away[1]), 0.4, 1.5);
    // at noon it goes home and under the ground, and in the evening it is out again
    for (let k = 0; k < 80 / DT; k++) s = hop(s, { ...senses, hour: 12.5, time: 0 }, DT, ways);
    must(`${who}: at noon it is in its hole, if it has one`, ways.hole ? s.inside === 1 && Math.hypot(s.to.x - 3, s.to.z - 2) < 0.15 : s.inside === 0, `${s.inside}`);
    for (let k = 0; k < 3 / DT; k++) s = hop(s, { ...senses, hour: 18, time: 0 }, DT, ways);
    must(`${who}: in the evening it is out`, s.inside === 0);
  }
  between(`${who}: a foot on the ground does not slide, in units`, slid, 0, 1e-9);
  between(`${who}: and every print is on the ground, on a slope too`, off, 0, 1e-9);
  between(`${who}: it keeps near its home, in units`, far, 0.5, ways.range + 0.2);
  between(`${who}: the longest hop, in units`, fastest, ways.long * 0.75, ways.long * 1.15);
  must(`${who}: it does hop about`, hops > 20, `${hops}`);
  must(`${who}: and does all that its kind does`, ['nibble', 'up', 'wash', 'loaf', 'go'].every((m) => moods.has(m)), [...moods].join());
  must(`${who}: it holds still when you come near`, bold === 0, `${bold}`);
  // its paws and feet are joined on, whatever it does
  const from = start!(7, stand(3, 0, 2), 0);
  let loose = 0;
  const end = (m: Mat4, at: V3, to: Mat4): void => {
    const [a, b] = [apply(m, at), apply(to, [0, 0.006, 0])];
    loose = Math.max(loose, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  };
  for (const act of ['hop', 'nibble', 'up', 'wash', 'loaf', 'watch', 'pet', 'glad']) {
    let n = from;
    for (let k = 0; k < 3 / DT; k++) {
      n = hop(n, { ...senses, act, time: k * DT }, DT, ways);
      const p = pose!(n, { ...senses, act, time: k * DT });
      for (const m of [0, 1]) {
        end(p.shin[m], [0, -0.026, 0], p.foot[m]);
        end(p.arm[m], [0, -0.036, 0], p.paw[m]);
      }
    }
  }
  between(`${who}: how far a foot comes loose, in units`, loose, 0, 0.009);
}
must('they are out in the morning and evening', about(7) && about(19) && !about(13) && !about(2));
