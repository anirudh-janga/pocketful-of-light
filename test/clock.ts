import { Gate } from '../src/core/registry.ts';
import { apply, minus, unit } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
import { TAU } from '../src/lib/numbers.ts';
import { Reach } from '../src/player/reach.ts';
import { clock, handsAt } from '../src/things/clock.ts';
import { things } from '../src/things/index.ts';
import { fresh } from '../src/world/state.ts';
import { HOURS, nextHour, turning, turnOn } from '../src/world/turning.ts';
import type { Turning } from '../src/world/turning.ts';
import { World } from '../src/world/world.ts';
import { land } from './map.ts';
import { between, must } from './say.ts';
// The platform clock tells the hour, and turning it on turns the day.
between('at three the short hand points right', handsAt(15).hours, TAU / 4 - 1e-9, TAU / 4 + 1e-9);
between('and the long one straight up', handsAt(15).minutes, -1e-9, 1e-9);
between('at half past six the long one points down', handsAt(6.5).minutes, Math.PI - 1e-9, Math.PI + 1e-9);

const state = fresh(0, 0, 0);
const world = new World(land, things(), new Gate({ clock: 'world' }), state).build();
const [it] = world.beings;
must('there is one clock, on the platform', world.beings.length === 1 && land.gap(land.toRail, it.at[12], it.at[14]) < 2.6);
const seen = it.thing.pose!({}, { ...world.senses(), hour: 15 });
for (const [side, out] of [[0, 1], [1, -1]] as const) { // from in front of each dial, three o'clock is to the right
  const tip = apply(seen.hours[side], [0, 0.06, 0]);
  must(`the hands go clockwise on side ${side}`, tip[0] * out > 0.059 && Math.sign(tip[2]) === out, tip.join());
}

const reach = new Reach(world);
const middle = apply(it.at, clock.use!.middle);
[state.you.x, state.you.z] = [it.at[12] + it.at[8] * 1.2, it.at[14] + it.at[10] * 1.2];
world.step(0.01, [state.you.x, state.you.z]);
const from: V3 = [state.you.x, it.at[13] + 0.55, state.you.z];
const sight = { from, way: unit(minus(middle, from)) };
must('it can be turned from beside it', reach.offer(sight)?.text === 'Turn the clock on');
const early = state.hour;
for (let k = 0; k < 60; k++) world.step(1, [state.you.x, state.you.z]);
between('a minute takes a real minute', (state.hour - early) * 60, 1 - 1e-6, 1 + 1e-6);
const start = state.hour;
must('a tap turns it', reach.tap(sight));
let most = 0;
for (let last = state.hour, k = 0; k < 60 * 4; k++) {
  world.step(1 / 60, [state.you.x, state.you.z]);
  most = Math.max(most, state.hour - last);
  must('the hour never goes back', state.hour >= last);
  last = state.hour;
}
between('it stops at the next hour', state.hour, nextHour(start), nextHour(start) + 0.05);
must('the light sweeps and does not jump', most < 0.08, `${most}`);

/** Turns from an hour, and again halfway if asked, and says where it ends and how many days went by. */
const after = (hour: number, twice = false): [number, number] => {
  const s = { ...fresh(0, 0, 0), hour };
  let t: Turning | null = turning(hour, null);
  for (let k = 0; t; k++) {
    t = turnOn(s, t, 0.1);
    if (twice && k === 12 && t) t = turning(s.hour, t);
  }
  return [+s.hour.toFixed(3), s.day];
};
must('after night comes the next morning', String(after(22.5)) === `${HOURS[0]},1`, String(after(22.5)));
must('two turns go two hours on', String(after(9.2, true)) === `${HOURS[3]},0`, String(after(9.2, true)));
