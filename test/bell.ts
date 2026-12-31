import { Gate } from '../src/core/registry.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { apply, minus, unit } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
import { Reach } from '../src/player/reach.ts';

import { REST, STRIKES, SWING, drawn, lean } from '../src/things/bell.ts';
import { chapel } from '../src/things/chapel.ts';
import type { Belfry } from '../src/things/chapel.ts';
import { things } from '../src/things/index.ts';
import { fresh } from '../src/world/state.ts';
import { World, callerOf } from '../src/world/world.ts';
import { between, must } from './say.ts';
// The chapel bell: it swings as a real one does, strikes as it is seen to, and is rung from beside the door.
let [jolt, before] = [0, lean(0)];
for (let t = 0; t < REST + 1; t += 1 / 60) {
  jolt = Math.max(jolt, Math.abs(lean(t) - before));
  before = lean(t);
}
between('radians the bell moves in one picture, at the most', jolt, 0.001, 0.06);
between('the bell is still before it is let go', Math.abs(lean(REST - 0.01)), 0, 0.002);
between('strokes from one pull', STRIKES.length, 2, 4);
must('each is softer than the last', STRIKES.every(([, hard], k) => !k || hard < STRIKES[k - 1][1]), STRIKES.map(([, h]) => h.toFixed(2)).join());
must('and falls where a swing ends', STRIKES.every(([t]) => Math.abs(lean(t)) > Math.abs(lean(t - 0.15)) && Math.abs(lean(t)) > Math.abs(lean(t + 0.15))));
between('seconds in a full swing of a bell 90 cm wide', SWING, 1.4, 2);
must('the rope goes down when you pull, and comes back', drawn(0) === 0 && drawn(0.25) > 0.1 && drawn(REST) < 0.001);

const land = new Land(firnmere);
const state = fresh(0, 0, 0);
const world = new World(land, things(), new Gate({ chapel: 'world' }), state).build();
const [it] = world.beings;
const { use } = chapel;
const rope = apply(it.at, use!.middle);
const foot = apply(it.at, [0.55, 0, 3.1]);
[state.you.x, state.you.z] = [foot[0], foot[2]];
world.step(0.01, [foot[0], foot[2]]);
const from: V3 = [foot[0], land.at(foot[0], foot[2]) + 0.55, foot[2]];
const reach = new Reach(world);
const sight = { from, way: unit(minus(rope, from)) };
must('beside the door it offers to ring the bell', reach.offer(sight)?.text === 'Ring the bell');
const used: string[] = [];
world.life.register('test', { used: ({ being }) => used.push(being.thing.id) });
const pulled = (): number => (it.state as Belfry).pulled;
must('a tap on the rope rings it', reach.tap(sight) && pulled() === 0 && used.length === 1);
const { voice, y } = callerOf(it);
must('and it is heard from the belfry, when it strikes', voice?.rung === STRIKES && y > it.at[13] + 4, `${y - it.at[13]}`);
world.step(1, [foot[0], foot[2]]);
reach.tap(sight);
must('while it swings back the rope waits for it', pulled() === 1);
world.step(3, [foot[0], foot[2]]);
reach.tap(sight);
must('and then it can be rung again', pulled() === 0);
const behind = apply(it.at, [0, 0, -3.4]);
[state.you.x, state.you.z] = [behind[0], behind[2]];
must('not from behind the chapel', reach.offer({ from: [behind[0], from[1], behind[2]], way: unit(minus(rope, behind)) }) === null);

const { hours, minutes } = it.pose!;
must('its clock has two hands on each of four sides', hours.length === 4 && minutes.length === 4);
