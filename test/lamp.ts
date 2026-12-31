import { lampsAt } from '../src/core/evening.ts';
import { Gate } from '../src/core/registry.ts';
import { apply, minus, unit } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { Reach } from '../src/player/reach.ts';
import { things } from '../src/things/index.ts';
import { flight, lamp, swing, tend } from '../src/things/lamp.ts';
import type { Lamp } from '../src/things/lamp.ts';
import { fresh } from '../src/world/state.ts';
import { World } from '../src/world/world.ts';
import { between, must } from './say.ts';
// The lanterns: the evening lights them and the morning puts them out, and so can you, one at a time.
const state = fresh(0, 0, 0);
state.flowing = false;
const world = new World(new Land(firnmere), things(), new Gate({ lamp: 'world' }), state).build();
const [it, other] = world.beings;
const middle = apply(it.at, lamp.use!.middle);
[state.you.x, state.you.z] = [it.at[12] + 0.8, it.at[14]];
const from: V3 = [state.you.x, middle[1] - 0.2, state.you.z];
const sight = { from, way: unit(minus(middle, from)) };
const reach = new Reach(world);
const wait = (seconds: number): void => {
  for (let t = 0; t < seconds; t += 0.05) world.step(0.05, [state.you.x, state.you.z]);
};
const at = (hour: number): Lamp => {
  state.hour = hour;
  wait(0.5);
  return it.state as Lamp;
};
const shown = (b = it): string => Object.entries(b.pose!).filter(([, spots]) => spots.some((m) => Math.hypot(m[0], m[1], m[2]) > 0)).map(([k]) => k).join();

must('lamps are out by day and burn at night', lampsAt(12, 1) === 0 && lampsAt(23, 1) > 2 && lampsAt(12, 3) === 0);
must('by day it is out', !at(12).lit && shown() === 'lamp,bar,chain,glass', shown());
must('and offers to be lit', reach.offer(sight)?.text === 'Light the lamp');
must('a tap lights it', reach.tap(sight));
wait(1);
must('then it burns in broad daylight', (it.state as Lamp).lit && shown() === 'lamp,bar,chain,flame,cold', shown());
must('and no other does', !(other.state as Lamp).lit);
must('at night it burns by itself again, and a moth comes', at(23).chosen === null && at(23).lit && shown() === 'lamp,bar,chain,glass,wing', shown());
must('it offers to be put out', reach.offer(sight)?.text === 'Put out the lamp' && reach.tap(sight));
wait(1);
must('then it is dark, and the moth has gone', !(it.state as Lamp).lit && shown() === 'lamp,bar,chain,cold', shown());
must('while the others burn', (other.state as Lamp).lit);
must('by day it goes by the hour again', at(12).chosen === null && !at(12).lit);
must('and the next evening it is lit', at(23).lit);
state.season = 3;
wait(0.1);
must('no moth flies in winter', at(23).lit && !shown().includes('wing'), shown());

// your choice is let go only when nobody can see it
for (const [chosen, burn] of [[true, 0.9], [false, 0.05]] as const) {
  must(`a choice holds while lamps burn at ${burn}`, tend({ chosen, lit: chosen, flame: Number(chosen), pulled: 9, own: 0 }, burn, 0.02).chosen === chosen);
}
must('the bar tips and comes back', swing(0.12).tip > 0.25 && swing(0.4).tip === 0 && swing(0).tip === 0);
must('the chain swings and comes to rest', Math.abs(swing(0.7).sway) > 0.1 && Math.abs(swing(8.9).sway) < 0.001);

let [near, far, quick] = [9, 0, 0];
for (let t = 0; t < 300; t += 1 / 60) {
  const [a, b] = [flight(t), flight(t + 1 / 60)];
  const out = Math.hypot(a.x, a.z);
  [near, far] = [Math.min(near, out), Math.max(far, out)];
  quick = Math.max(quick, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) * 60);
}
must('the moth never goes through the lantern', near > 0.078 + 0.027, `${near}`); // its corner posts, and a wing
between('it keeps close to the light', far, 0.15, 0.25);
between('it flutters, and does not dart, in units a second', quick, 0.2, 1);
