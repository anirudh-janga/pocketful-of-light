import { Gate } from '../src/core/registry.ts';
import { minus } from '../src/lib/matrix.ts';
import type { V3 } from '../src/lib/matrix.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { eyesOf, free, rise, settle, sitOn, stillness, turned } from '../src/player/resting.ts';
import type { Rest } from '../src/player/resting.ts';
import { EYE, Paths } from '../src/player/walk.ts';
import { things } from '../src/things/index.ts';
import { ADMITTED } from '../src/world/admitted.ts';
import { fresh } from '../src/world/state.ts';
import { World } from '../src/world/world.ts';
import { mixOf } from '../src/sound/mix.ts';
import { yearOf } from '../src/sound/year.ts';
import { between, must } from './say.ts';
// The benches: they stand level, with the view before them, and you sit down and get up without a jolt.
const world = new World(new Land(firnmere), things(), new Gate(ADMITTED), fresh(0, 0, 0)).build();
const { land } = world;
const benches = world.beings.filter((b) => b.thing.id === 'bench');
must('each view of the map has a bench', benches.length === firnmere.views.length, `${benches.length}`);
const paths = new Paths(world.site).learn(world);
for (const { at } of benches) {
  const [x, y, z] = [at[12], at[13], at[14]];
  const name = `the bench at ${x.toFixed(0)}, ${z.toFixed(0)}`;
  const spot = (aside: number, ahead: number): [number, number] => [x + at[0] * aside + at[8] * ahead, z + at[2] * aside + at[10] * ahead];
  for (const aside of [-0.21, 0.21]) for (const ahead of [-0.07, 0.07]) between(`${name} stands on the ground`, y - land.at(...spot(aside, ahead)), -0.06, 0.06);
  must(`nothing stands in the view from ${name}`, !world.beings.some((b) => {
    if (b.at === at || b.thing.where || b.thing.group === 'Flowers' || b.thing.id === 'flowers') return false;
    const [dx, , dz] = minus([b.at[12], 0, b.at[14]], [x, 0, z]);
    const ahead = dx * at[8] + dz * at[10];
    return ahead > 0 && ahead < 7 && Math.abs(dx * at[0] + dz * at[2]) < 0.5;
  }));
  let me = { x: spot(0, 0.4)[0], y: y + 0.05, z: spot(0, 0.4)[1] };
  for (let k = 0; k < 30; k++) me = paths.walk(me, at[8] * 0.05, at[10] * 0.05);
  between(`you can walk off from ${name}`, Math.hypot(me.x - x, me.z - z), 1.5, 2.2);
}

const [it] = benches;
const before = (far: number): [number, number] => [it.at[12] + it.at[8] * far, it.at[14] + it.at[10] * far];
must('you sit down from in front', free(world, ...before(0.8)) === it);
must('not from behind, or from far off', free(world, ...before(-0.6)) === null && free(world, ...before(1.6)) === null);

for (const dt of [1 / 120, 1 / 60, 0.1]) {
  const [x, z] = before(1);
  let r: Rest | null = sitOn(it, [x, land.at(x, z) + EYE, z]);
  let turn = r.turn + 3;
  let [last, quick, quickest] = [eyesOf(r), 0, 0];
  const pass = (seconds: number): void => {
    for (let t = 0; t < seconds && r; t += dt) {
      const next: Rest | null = settle(r, dt);
      const by = next && !next.rising ? turned(r, r.down, next.down, turn) : 0;
      turn += by;
      quickest = Math.max(quickest, Math.abs(by) / dt);
      const now: V3 = eyesOf(next ?? { ...r, down: 0 });
      quick = Math.max(quick, Math.hypot(...minus(now, last)) / dt);
      [r, last] = [next, now];
    }
  };
  pass(1.3);
  must('after a second you sit, and look where the bench does', r?.down === 1 && Math.abs(turn - r.turn) < 1e-6, `${turn - (r?.turn ?? 0)}`);
  between('your eyes are at sitting height, in units', last[1] - it.at[13], 0.38, 0.42);
  must('it takes a while to grow still', stillness(r) === 0);
  pass(20);
  must('and then it is', stillness(r) === 1);
  const [fx, fz] = r!.before;
  r = rise(r!, land.at(fx, fz));
  pass(1.3);
  must('you are up again after a second', r === null && Math.abs(last[1] - land.at(fx, fz) - EYE) < 1e-6 && Math.hypot(last[0] - fx, last[2] - fz) < 1e-6);
  between('nothing jolts: the most your eyes move, in units a second', quick, 0.4, 2.2);
  between('and the most they turn, in radians a second', quickest, 1, 4.5);
}

const heard = { hour: 11, stars: 0, toLake: 4, stream: 0.4, high: 2, time: 0, inside: false, year: yearOf(1, 18, 0) };
const [walking, resting] = [mixOf(heard), mixOf({ ...heard, still: 1 })];
must('small sounds come forward a little, and the pines step back', resting.stream > walking.stream && resting.stream < walking.stream * 1.2 && resting.pines < walking.pines);
