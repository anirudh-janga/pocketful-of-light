import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { TAU } from '../src/lib/numbers.ts';
import { JOINT, hums, knocks, near, nearest, passes, puffs, softly } from '../src/sound/wheels.ts';
import type { Beat, Train } from '../src/sound/wheels.ts';
import { AXLES, ENGINE, MIDDLES, PUFF } from '../src/things/train.ts';
import { SPEED, WAIT, trainAt } from '../src/world/timetable.ts';
import { between, must } from './say.ts';
import { JOINTS, PUFFS } from './standards.ts';
// The sound of the train, against the train itself: every knock is a wheel at a joint, and every puff a part of a turn.
const { railway } = new Land(firnmere);
const at = (time: number, yours: number | null): Train => {
  const [{ gone, speed }, engine, ...coaches] = [0, ENGINE / 4, ...MIDDLES].map((back) => trainAt(railway, time, back));
  return { gone, speed, engine, coaches, axles: AXLES, puff: PUFF, yours };
};
between('metres from one joint of the rails to the next', JOINT * 3, ...JOINTS.metres);
between('puffs in one turn of the wheels', (TAU * 0.15) / PUFF, PUFFS.inATurn - 0.01, PUFFS.inATurn + 0.01);
must('a mark is passed once, and at the right moment', JSON.stringify(passes(4, 6, 5)) === '[{"after":0.5,"count":1}]', JSON.stringify(passes(4, 6, 5)));
must('a mark on the edge of two steps is passed once', passes(4, 5, 5).length + passes(5, 6, 5).length === 1);
must('a jump to another time is silent', !passes(0, 40, 5).length && !passes(40, 0, 5).length);

/** Rides on for a while, in steps of `dt` seconds. */
function ride(from: number, long: number, dt: number): { knocks: number; puffs: { time: number; loud: number }[]; first: number } {
  let [before, many, first] = [at(from, 1), 0, 0];
  const steam: { time: number; loud: number }[] = [];
  for (let k = 1; k <= Math.round(long / dt); k++) {
    const now = at(from + k * dt, 1);
    const seat = now.coaches[1];
    const heard = knocks(now, before.gone, seat);
    if (heard.length && !first) first = from + (k - 1 + heard[0].after) * dt;
    many += heard.length;
    steam.push(...puffs(now, before, seat).map((b: Beat) => ({ time: from + (k - 1 + b.after) * dt, loud: b.loud })));
    before = now;
  }
  return { knocks: many, puffs: steam, first };
}
const [smooth, rough] = [ride(WAIT, 20, 1 / 60), ride(WAIT, 20, 0.1)];
must('as many knocks and puffs however often it is worked out', smooth.knocks === rough.knocks && Math.abs(smooth.puffs.length - rough.puffs.length) <= 1,
  JSON.stringify([smooth.knocks, rough.knocks, smooth.puffs.length, rough.puffs.length]));
between('and the first comes at the same moment, in seconds', Math.abs(smooth.first - rough.first), 0, 0.05);
const cruise = WAIT + 14;
between('knocks in ten seconds on the way: twelve axles, and a joint every 15 metres', ride(cruise, 10, 0.1).knocks, (SPEED * 10 * 12) / JOINT - 6, (SPEED * 10 * 12) / JOINT + 6);
const gaps = smooth.puffs.slice(1).map((p, k) => p.time - smooth.puffs[k].time);
must('puffs come slowly at first, and then quicker', smooth.puffs.length > 10 && gaps[0] > gaps[5] * 1.5 && gaps[5] > gaps.at(-1)!, gaps.map((g) => g.toFixed(2)).join());
must('and die away before they run into each other', smooth.puffs.at(-1)!.loud < 0.05 && 1 / gaps.at(-1)! < 8, `${(1 / gaps.at(-1)!).toFixed(1)} a second`);
must('there is no steam on the way', !ride(cruise, 10, 0.1).puffs.length);
const slowing = { ...at(cruise, 1), speed: 1 };
must('nor as she comes to rest', !puffs(slowing, { gone: slowing.gone - 0.3, speed: 1.2 }, slowing.engine).length);

const [still, going] = [at(5, null), at(cruise, null)];
must('at rest she breathes and nothing rolls', hums(still, still.engine).resting > 0.2 && hums(still, still.coaches[1]).rolling === 0);
must('on the way she rolls, and breathes no more', hums(going, going.coaches[1]).rolling > 0.05 && hums(going, going.engine).resting === 0);
must('in your seat you hear your own carriage most', nearest(at(cruise, 1), going.coaches[1]) === 1);
const [o, off] = [{ x: 0, y: 0, z: 0 }, (x: number) => ({ x, y: 0, z: 0 })];
between('half as loud from twice as far', near(o, off(30)) / near(o, off(15)), 0.49, 0.51);
must('and gone at 180 metres', near(o, off(60)) === 0 && near(o, off(1)) === 1);
must('she goes more softly where no bird sings', softly(0) < 0.75 && softly(0.9) === 1);
