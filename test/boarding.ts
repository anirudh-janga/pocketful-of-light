import { Gate } from '../src/core/registry.ts';
import { apply, minus, unit } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
import { place } from '../src/page/tag.ts';
import { boarding, closest } from '../src/player/boarding.ts';
import { Reach } from '../src/player/reach.ts';
import { things } from '../src/things/index.ts';
import { fresh } from '../src/world/state.ts';
import { World } from '../src/world/world.ts';
import { land } from './map.ts';
import { between, must } from './say.ts';
// Getting on at any part of the train, and the label that says so.
const state = fresh(0, 0, 0);
const world = new World(land, things(), new Gate({ coach: 'world' }), state).build();
const reach = new Reach(world);
let rides = 0;
reach.add(boarding(world, () => rides++));
const { you } = state;
world.step(0.01, [0, 0]);
const coaches = world.beings.filter((b) => b.thing.id === 'coach');
const stands = (k: number, aside: number, along: number): { from: V3; way: V3 } => {
  const from = apply(coaches[k].at, [aside, 0.55, along]);
  [you.x, you.z] = [from[0], from[2]];
  return { from, way: unit(minus(apply(coaches[k].at, [0, 0.55, along]), from)) };
};
for (const k of [0, 1, 2]) {
  for (const along of [-1.7, 0, 1.7]) {
    const sight = stands(k, 1.4, along);
    must(`you can get on carriage ${k} at ${along}`, reach.offer(sight)?.text === 'Get on the train' && reach.tap(sight));
    between('its label is on the side you stand at', Math.hypot(closest(world, you.x, you.z)[0] - you.x, closest(world, you.x, you.z)[2] - you.z), 0.8, 1.1);
  }
}
must('each tap got on once', rides === 9, `${rides}`);
must('not from across the lane', reach.offer(stands(1, 4, 0)) === null);
state.time = 60;
must('not while it runs', reach.offer(stands(1, 1.4, 0)) === null);

const label = { wide: 160, high: 44 };
const phone = { wide: 390, high: 844, top: 70, side: 12, low: 150 };
const at = (x: number, y: number, ahead = true): { x: number; y: number } => place({ x, y, ahead }, label, phone);
must('the label is just above its thing', at(0.5, 0.5).x === 195 && at(0.5, 0.5).y === 408);
for (const [x, y] of [[-3, -3], [9, 9], [0, 1], [1, 0]]) {
  const spot = at(x, y);
  must(`the label stays on the screen for ${x}, ${y}`, spot.x >= 92 && spot.x <= 298 && spot.y >= 114 && spot.y <= 694, JSON.stringify(spot));
}
must('what is behind you waits at the side to turn to', at(1, 0.5, false).x === 298 && at(0, 0.5, false).x === 92);
