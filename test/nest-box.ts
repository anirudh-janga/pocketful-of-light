import { Gate } from '../src/core/registry.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { apply, minus, unit } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
import { Reach } from '../src/player/reach.ts';
import { things } from '../src/things/index.ts';
import { flit, nestBox, song } from '../src/things/nest-box.ts';
import type { Bird } from '../src/things/nest-box.ts';
import { fresh } from '../src/world/state.ts';
import { World } from '../src/world/world.ts';
import { between, must } from './say.ts';
// The nest box: its bird sings while the valley is heard, and sleeps while it is hushed.
const land = new Land(firnmere); // its own, as a station levels the ground
const state = fresh(0, 0, 0);
const world = new World(land, things(), new Gate({ station: 'world', 'nest-box': 'world' }), state).build();
const boxes = world.beings.filter((b) => b.thing === nestBox);
const [it] = boxes;
must('there is one, by the platform', boxes.length === 1 && land.gap(land.toRail, it.at[12], it.at[14]) < 3);

const middle = apply(it.at, nestBox.use!.middle);
[state.you.x, state.you.z] = [it.at[12] + it.at[8], it.at[14] + it.at[10]];
const beside = (dt: number): void => world.step(dt, [state.you.x, state.you.z]);
beside(0.01);
const from: V3 = [state.you.x, middle[1], state.you.z];
const sight = { from, way: unit(minus(middle, from)) };
const reach = new Reach(world);
const granted: string[] = [];
world.life.register('test', { granted: ({ wish }) => granted.push(`${wish} ${state.sound}`) });
must('it offers to hush the valley', reach.offer(sight)?.text === 'Hush the valley');
must('a tap hushes it, and says so at once', reach.tap(sight) && !state.sound && granted.join() === 'sound false', granted.join());
beside(0.01);
must('then it offers to let it sing again', reach.offer(sight)?.text === 'Let the valley sing');
must('and does', reach.tap(sight) && state.sound && granted.length === 2);

const senses = world.senses();
const shows = (b: Bird, part: string): boolean => Math.abs(nestBox.pose!(b, senses)[part][0][0]) + Math.abs(nestBox.pose!(b, senses)[part][0][8]) > 0;
for (const dt of [1 / 120, 1 / 60, 0.1]) {
  let bird = flit(null, true, dt);
  must('awake, it is on its perch and not in its bed', shows(bird, 'body') && !shows(bird, 'sleeper'));
  let turned = 0;
  let quick = 0;
  let last = nestBox.pose!(bird, senses).body[0];
  for (let t = 0; t < 2.5; t += dt) {
    bird = flit(bird, false, dt);
    if (bird.out < 1) turned ||= bird.turn;
    if (!shows(bird, 'body')) continue;
    const now = nestBox.pose!(bird, senses).body[0];
    quick = Math.max(quick, Math.hypot(now[12] - last[12], now[13] - last[13], now[14] - last[14]) / dt);
    last = now;
  }
  must('it turns round before it goes in', turned > 2.4, `${turned}`);
  between('it slips in and does not jump, in units a second', quick, 0.05, 0.4);
  must('hushed, it is asleep inside', bird.out === 0 && shows(bird, 'sleeper') && !shows(bird, 'body') && !shows(bird, 'head'));
  for (let t = 0; t < 2.5; t += dt) bird = flit(bird, true, dt);
  must('woken, it looks out from its perch', bird.out === 1 && bird.turn === 0 && !shows(bird, 'sleeper'));
}
const notes = Array.from({ length: 530 }, (_, k) => song(k / 100));
must('it opens its beak, and shuts it to breathe', notes.some((n) => n.beak > 0.9) && notes.slice(300).every((n) => n.beak === 0));
