import { Atlas } from '../src/atlas/atlas.ts';
import { INK } from '../src/atlas/inks.ts';
import { WIDE } from '../src/atlas/chart.ts';
import { Gate } from '../src/core/registry.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { along } from '../src/map/railway.ts';
import { Explorer } from '../src/player/explorer.ts';
import { things } from '../src/things/index.ts';
import { ADMITTED } from '../src/world/admitted.ts';
import { ahead, announced, chosen, choose, told } from '../src/world/journey.ts';
import { fresh } from '../src/world/state.ts';
import { SPEED, heading, restsIn, roundTrip, standing } from '../src/world/timetable.ts';
import { World } from '../src/world/world.ts';
import { between, must } from './say.ts';
// Choosing a stop on the map and riding there: from every stop, to every other.
const land = new Land(firnmere); // of its own: a world that is built on it changes it
const { railway } = land;
const whole = roundTrip(railway);
for (const stop of railway.stops) {
  for (let t = 3; t < whole; t += 17.3) {
    const wait = restsIn(railway, t, stop);
    must(`the train is at ${stop.name} when it was said to be, from ${t}`, standing(railway, t + wait + 0.01) === stop && wait < whole);
    must(`and not before, from ${t}`, wait === 0 || standing(railway, t + wait - 0.5) !== stop);
  }
}

const state = fresh(0, 0, 0);
const world = new World(land, things(), new Gate(ADMITTED), state).build();
world.beings = world.beings.filter((b) => b.thing.group === 'Trains');
const you = new Explorer(world);
const stand = (at: number): void => {
  const p = along(railway, at - 8);
  Object.assign(state.you, { aboard: false, x: p.x + Math.cos(p.turn) * 1.4, z: p.z - Math.sin(p.turn) * 1.4 });
};
for (const from of railway.stops) {
  for (const to of railway.stops) {
    state.bound = null;
    state.time = 7;
    stand(from.at);
    choose(world, to.name);
    if (from === to) {
      must('the stop you are at is not somewhere to ride to', chosen(world) === null);
      continue;
    }
    const way = `${from.name} to ${to.name}`;
    must(`${way}: the map says where the train is taken`, told(world).startsWith(`The train to ${to.name}`) && told(world).includes(from.name), told(world));
    state.time += restsIn(railway, state.time, from) + 1;
    must(`${way}: it says when the train is there`, told(world).includes('is waiting'), told(world));
    world.step(0.01, [0, 0]);
    you.board();
    const said = new Set<string>();
    let rode = 0;
    while (standing(railway, state.time) !== to && rode < whole) {
      world.step(0.5, [0, 0]);
      rode += 0.5;
      said.add(announced(world));
    }
    must(`${way}: it is announced, and then you are there`, [...said].filter(Boolean).join() === `Next stop: ${to.name}.,This is ${to.name}.`, [...said].join());
    between(`${way}: seconds on the way`, rode, 60, whole);
    const offer = you.offer();
    must(`${way}: you can get off`, offer?.text === `Get off at ${to.name}`, offer?.text);
    offer?.act();
    const p = along(railway, to.at - 8);
    between(`${way}: units from the middle of its platform`, Math.hypot(state.you.x - p.x, state.you.z - p.z), 0, 3);
    must(`${way}: and the ride is over`, chosen(world) === null && !state.you.aboard);
  }
}
const [first, second, third] = railway.stops;
stand(first.at);
choose(world, second.name);
choose(world, third.name);
must('another choice takes the place of the first', chosen(world) === third);
choose(world, third.name);
must('the same stop again lets it go', chosen(world) === null);
state.bound = 'Nowhere';
must('a stop that is no longer there is not chosen', chosen(world) === null && told(world) === 'Choose a stop, and ride there.');
{ // a seat in the train turns as evenly as the line does. It once twitched, twice a second: the bends were rows of short straight bits
  const step = 1 / 60;
  const turns: number[] = [];
  for (let at = 0; at < railway.length; at += SPEED * step) {
    const by = along(railway, at + SPEED * step).turn - along(railway, at).turn;
    turns.push(Math.atan2(Math.sin(by), Math.cos(by)) / step);
  }
  const jerk = Math.max(...turns.slice(1).map((t, k) => Math.abs(t - turns[k]) / step)) * (180 / Math.PI);
  must('the train does not twitch as it takes a bend', jerk < 2.5, `${jerk} degrees a second, each second`);
}
must('the next stop after the station is the second', heading(railway, 60) === second);

// on the map: the way there is drawn on the line, and only the way there
const atlas = new Atlas(world);
const gold = (): number => atlas.now(false).dots.reduce((n, ink, k) => n + Number(ink === INK.gold && k > WIDE), 0);
state.bound = null;
const plain = gold();
state.you.aboard = false;
choose(world, second.name);
must('the way there is drawn on the line', gold() > plain + 40, `${plain}, ${gold()}`);
const short = ahead(world)!.long;
choose(world, third.name);
must('it is as long as the ride', Math.abs(short - (second.at - first.at)) < 1e-9 && Math.abs(ahead(world)!.long - (third.at - first.at)) < 1e-9);
for (const { name, x, y } of atlas.stops()) must(`${name} is on the map`, x > 0 && y > 0 && x < WIDE && y < WIDE);
