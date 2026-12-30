import { Gate } from '../src/core/registry.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { minus, unit } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
import { Reach } from '../src/player/reach.ts';
import { things } from '../src/things/index.ts';
import type { Roaming } from '../src/abilities/roam.ts';
import { fresh } from '../src/world/state.ts';
import { World } from '../src/world/world.ts';
import { must } from './say.ts';
// What is close enough to use, and what a tap lands on.
const state = fresh(0, 0, 0);
const world = new World(new Land(firnmere), things(), new Gate({ barn: 'world', cow: 'world', stalled: 'world' }), state).build();
const reach = new Reach(world);
const beings = (id: string) => world.beings.filter((b) => b.thing.id === id);

/** Stands you this far from it, on the side it faces (or behind it), looking at it. */
function by(b: (typeof world.beings)[0], far: number, side = 1) {
  const go = (): void => {
    [state.you.x, state.you.z] = [b.at[12] + b.at[8] * far * side, b.at[14] + b.at[10] * far * side];
  };
  go();
  world.step(0.01, [state.you.x, state.you.z]);
  go();
  const from: V3 = [state.you.x, b.at[13] + 0.55, state.you.z];
  return { from, way: unit(minus([b.at[12], b.at[13] + 0.4, b.at[14]], from)) };
}
const [one] = beings('cow');
const near = by(one, 1.3);
const offer = reach.offer(near);
must('a cow beside you can be petted', offer?.text === 'Pet the cow', offer?.text);
must('the offer says where she is', !!offer && Math.hypot(offer.at[0] - one.at[12], offer.at[2] - one.at[14]) < 0.3);
must('not when you look the other way', reach.offer({ ...near, way: [-near.way[0], 0, -near.way[2]] }) === null);
must('a tap on the sky does nothing', !reach.tap({ ...near, way: [0, 1, 0] }));
must('a tap on her pets her', reach.tap(near) && (one.state as Roaming).mood === 'pet');
const far = by(one, 6);
must('from further off she is not offered', reach.offer(far) === null);
one.state = { ...(one.state as Roaming), mood: 'graze', left: 5 };
must('but a tap calls her over', reach.tap(far) && (one.state as Roaming).mood === 'follow');
state.season = 3;
must('in winter there is no cow in the meadow to pet', reach.offer(by(one, 1.3)) === null);
const [indoors] = beings('stalled');
must('there is one in the barn, from the side she faces', reach.offer(by(indoors, 1.2))?.text === 'Pet the cow');
must('and not through the wall behind her', reach.offer(by(indoors, 1.2, -1)) === null);
let used = 0;
const away = reach.add({ at: [500, 0, 500], round: 0.2, near: 1.5, text: () => 'Ring the bell', act: () => used++ });
Object.assign(state.you, { x: 500, z: 501 });
const spot = { from: [500, 0.55, 501] as V3, way: unit([0, -0.55, -1]) };
must('a fixed spot can be used', reach.offer(spot)?.text === 'Ring the bell' && reach.tap(spot) && used === 1);
away();
must('and taken away', reach.offer(spot) === null);
