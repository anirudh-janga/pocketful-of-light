import { Gate } from '../src/core/registry.ts';
import { apply, minus, unit } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Reach } from '../src/player/reach.ts';
import { mapBoard, painted } from '../src/things/map-board.ts';
import { things } from '../src/things/index.ts';
import { fresh } from '../src/world/state.ts';
import { World } from '../src/world/world.ts';
import { land } from './map.ts';
import { must } from './say.ts';
// The map at the station shows the valley as it is, and looking at it opens the map.
const across = 60;
const inks = painted(firnmere, across);
const at = (x: number, z: number): string => {
  const [i, j] = [x, z].map((v) => Math.floor((v / firnmere.wide + 0.5) * across));
  return inks[j * across + i];
};
must('the lake is painted where the lake is', at(6, 1) === 'water' && at(-20, 5) === 'water');
must('the glacier is in the north', at(-20, -172) === 'ice' && !inks.slice(inks.length / 2).includes('ice'));
must('the line passes the station', at(firnmere.station[0], firnmere.station[1]) === 'line');

const state = fresh(0, 0, 0);
const world = new World(land, things(), new Gate({ platform: 'world', 'map-board': 'world' }), state).build();
const boards = world.beings.filter((b) => b.thing.id === 'map-board');
const [it] = boards;
must('there is one on the platform of every stop', boards.length === land.railway.stops.length
  && boards.every((b, k) => b.placement.look === k && land.gap(land.toRail, b.at[12], b.at[14]) < 2.6));
const asked: string[] = [];
world.life.register('listener', { granted: ({ wish }) => void asked.push(wish) });
const reach = new Reach(world);
/** Looks at the board from this far in front of it, or from behind. */
const from = (far: number): { from: V3; way: V3 } => {
  const eye = apply(it.at, [0, 0.55, far]);
  [state.you.x, state.you.z] = [eye[0], eye[2]];
  world.step(0.01, [eye[0], eye[2]]);
  return { from: eye, way: unit(minus(apply(it.at, mapBoard.use!.middle), eye)) };
};
must('you can look at it from in front', reach.offer(from(1.1))?.text === 'Look at the map');
must('and not from behind', reach.offer(from(-1.1)) === null);
const { season, sound } = state;
must('a tap asks for the map, and for nothing else', reach.tap(from(1.1)) && asked.join() === 'map' && state.season === season && state.sound === sound);
