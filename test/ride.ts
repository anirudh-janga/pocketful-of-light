import { firnmere } from '../src/map/firnmere.ts';
import { Photographer, WAYS } from '../src/player/photographer.ts';
import { things } from '../src/things/index.ts';
import { ADMITTED } from '../src/world/admitted.ts';
import { Gate } from '../src/core/registry.ts';
import { fresh } from '../src/world/state.ts';
import { roundTrip } from '../src/world/timetable.ts';
import { World } from '../src/world/world.ts';
import { land } from './map.ts';
import { must } from './say.ts';
// A ride all the way round, sixty times a second, from the seat and from outside. The camera
// may speed up, but it may never jump: each frame has to go on much as the last one did.
const DT = 1 / 60;
const TURN = 0.0012; // radians: about one dot on a screen 900 high
const MOVE = 0.0025; // units, 7 mm
const world = new World(land, things(), new Gate(ADMITTED), fresh(firnmere.views[0].at[0], firnmere.views[0].at[1], 0)).build();
world.beings = world.beings.filter((b) => b.thing.group === 'Trains');
const you = new Photographer(world);
you.offer(); // stands at the platform
const { state } = world;
for (const way of WAYS) {
  you.way = way;
  state.time = 0;
  state.you.aboard = true;
  let worst = { turn: 0, move: 0, at: [0, 0] };
  const past: { p: number[]; f: number[] }[] = [];
  for (let t = 0; t < roundTrip(land.railway.length); t += DT) {
    you.step(DT, { ahead: 0, aside: 0, hurry: false });
    world.step(DT, [0, 0]);
    const cam = you.aim(1.6);
    const e = cam.matrixWorld.elements;
    past.push({ p: [e[12], e[13], e[14]], f: [e[8], e[9], e[10]] });
    if (past.length < 3) continue;
    const [a, b, c] = past;
    past.shift();
    const jolt = (l: 'p' | 'f'): number => Math.hypot(...a[l].map((v, i) => v - 2 * b[l][i] + c[l][i]));
    const [turn, move] = [jolt('f'), jolt('p')];
    if (turn > worst.turn) worst = { ...worst, turn, at: [t, worst.at[1]] };
    if (move > worst.move) worst = { ...worst, move, at: [worst.at[0], t] };
  }
  const said = `turn ${worst.turn.toFixed(5)} at ${worst.at[0].toFixed(1)} s, move ${worst.move.toFixed(5)} at ${worst.at[1].toFixed(1)} s`;
  must(`the ride is smooth, seen by: ${way}`, worst.turn < TURN && worst.move < MOVE, said);
}
