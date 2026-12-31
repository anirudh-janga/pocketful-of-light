import { Gate } from '../src/core/registry.ts';
import { apply, minus, unit } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
import { Reach } from '../src/player/reach.ts';
import { things } from '../src/things/index.ts';
import { turnStage, weatherHouse } from '../src/things/weather-house.ts';
import type { Turned } from '../src/things/weather-house.ts';
import { fresh } from '../src/world/state.ts';
import { World } from '../src/world/world.ts';
import { land } from './map.ts';
import { between, must } from './say.ts';
// The weather house shows the season, and sending out the next animal brings the next one in.
const state = fresh(0, 0, 0);
const world = new World(land, things(), new Gate({ 'weather-house': 'world' }), state).build();
const [it] = world.beings;
must('there is one, on the platform', world.beings.length === 1 && land.gap(land.toRail, it.at[12], it.at[14]) < 2.6);

const middle = apply(it.at, weatherHouse.use!.middle);
[state.you.x, state.you.z] = [it.at[12] + it.at[8] * 1.2, it.at[14] + it.at[10] * 1.2];
const beside = (dt: number): void => world.step(dt, [state.you.x, state.you.z]);
beside(0.01);
const from: V3 = [state.you.x, it.at[13] + 0.55, state.you.z];
const sight = { from, way: unit(minus(middle, from)) };
const reach = new Reach(world);
for (const [k, next] of ['autumn', 'winter', 'spring', 'summer'].entries()) {
  must(`it offers ${next}`, reach.offer(sight)?.text === `Bring in ${next}`, reach.offer(sight)?.text);
  must('a tap brings it in', reach.tap(sight) && state.season === (k + 2) % 4);
  beside(0.01);
}

/** Which way the animal of a season looks out, from -1 (into the house) to 1 (out of the door). */
const out = (turned: Turned, season: number): number => {
  const m = weatherHouse.pose!(turned, { ...world.senses(), season: 0 }).stage[0];
  const a = (season / 4) * Math.PI * 2;
  const [there, still] = [apply(m, [Math.sin(a), 0, Math.cos(a)]), apply(m, [0, 0, 0])];
  return unit(minus(there, still))[2];
};
for (const dt of [1 / 120, 1 / 60, 0.1]) { // a slow phone takes steps of a tenth of a second
  for (let season = 0; season < 4; season++) {
    let now = turnStage(null, season, dt);
    between(`the animal of season ${season} stands in the door`, out(now, season), 1 - 1e-9, 1 + 1e-9);
    const [start, next] = [now.turn, (season + 1) % 4];
    let far = 0;
    for (let t = 0; t < 4; t += dt) {
      now = turnStage(now, next, dt);
      far = Math.max(far, now.turn - start);
    }
    between('the next one comes round by the shorter way, and stops in the door', now.turn - start, 0.99, 1.01);
    between('it rocks a little as it stops', far, 1.02, 1.25);
    between('and it is the right one', out(now, next), 0.999, 1 + 1e-9);
  }
}
