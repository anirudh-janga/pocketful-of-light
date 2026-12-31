import { mix, smooth } from '../lib/numbers.ts';
import type { Spot } from './perch.ts';
// What a train sounds like where you are, from how far it has gone. Numbers only, and nothing here keeps time by itself:
// a wheel knocks when it comes to a joint between two rails, and steam puffs as the wheels of the engine turn.
export const JOINT = 5; // units, 15 metres: a common length of rail
const FULL = 2.6; // units a second at which it is as loud as it gets, the same as SPEED in src/world/timetable.ts
const CLOSE = 4; // units, 12 metres: nearer than this it grows no louder, and further off it is half as loud from twice as far
const CHIMNEY = 7; // the same for the engine: her steam is thrown up high, so she is heard further along the platform
const [FADES, HEARD] = [35, 60]; // units: from here on it is lost among the trees, and from there on it is gone
const THROUGH = 0.35; // what comes through the walls from the other carriages
const AHEAD = 0.6; // and from the engine, through the open tops of the windows
const LEAP = 2; // units: more than this in one step is not riding, but a jump to another time
const [SLOW, QUICK] = [3, 7]; // puffs a second: the driver shuts off the steam bit by bit as she gathers speed
const LIGHT = 0.5; // every other puff is a lighter one, as in most old engines
const LOUD = { rolling: 0.12, resting: 0.42, knock: 0.36, puff: 1.2 } as const;

/** The train as it is now. `axles` are how far the wheels of each carriage are behind the front, and `puff` how far it goes for one. */
export interface Train {
  gone: number; speed: number; engine: Spot; coaches: readonly Spot[];
  axles: readonly (readonly number[])[]; puff: number;
  /** the carriage you sit in */
  yours: number | null;
}
/** One sound to play: after which share of the step, and how loud. */
export interface Beat { after: number; loud: number }

/** How softly she goes where the valley itself is quiet, at night and in the snow. `birds` is how much of them there is. */
export const softly = (birds: number): number => mix(0.68, 1, smooth(0, 0.5, birds));

/** How much of a sound at `s` reaches you. */
export function near(s: Spot, you: Spot, close = CLOSE): number {
  const far = Math.hypot(s.x - you.x, s.y - you.y, s.z - you.z);
  return Math.min(1, close / far) * smooth(HEARD, FADES, far);
}

/** When something that goes from `from` to `to` passes a mark, one every `every`, as shares of the way. `count` numbers the mark. */
export function passes(from: number, to: number, every: number): { after: number; count: number }[] {
  if (to <= from || to - from > LEAP) return [];
  const found = [];
  for (let count = Math.floor(from / every) + 1; count * every <= to; count++) found.push({ after: (count * every - from) / (to - from), count });
  return found;
}

/** How much of a carriage reaches you: yours is all round you, and the walls keep the others out. */
const reaches = (t: Train, k: number, you: Spot): number => (t.yours === k ? 1 : near(t.coaches[k], you) * (t.yours === null ? 1 : THROUGH));
const fromEngine = (t: Train, you: Spot): number => near(t.engine, you, CHIMNEY) * (t.yours === null ? 1 : AHEAD);

/** The carriage you hear most of. */
export const nearest = (t: Train, you: Spot): number =>
  t.coaches.reduce((best, _, k) => (reaches(t, k, you) > reaches(t, best, you) ? k : best), 0);

/** The two that go on and on: wheels rolling, and an engine that breathes while it waits. */
export function hums(t: Train, you: Spot): { rolling: number; resting: number } {
  const fast = Math.min(1, t.speed / FULL);
  return {
    rolling: LOUD.rolling * fast ** 1.3 * reaches(t, nearest(t, you), you),
    resting: LOUD.resting * smooth(1, 0, t.speed) * fromEngine(t, you),
  };
}

/** The knocks of the wheels since `gone`. */
export function knocks(t: Train, gone: number, you: Spot): Beat[] {
  const hard = LOUD.knock * mix(0.35, 1, Math.min(1, t.speed / FULL));
  return t.axles.flatMap((axles, k) => {
    const loud = hard * reaches(t, k, you);
    return loud < 0.01 ? [] : axles.flatMap((back) => passes(gone - back, t.gone - back, JOINT).map(({ after }) => ({ after, loud })));
  });
}

/** The puffs of the engine since `gone`: only while she gathers speed, for she rolls to a stop without steam. */
export function puffs(t: Train, before: { gone: number; speed: number }, you: Spot): Beat[] {
  if (t.speed <= before.speed) return [];
  const loud = LOUD.puff * smooth(QUICK, SLOW, t.speed / t.puff) * fromEngine(t, you);
  return loud < 0.01 ? [] : passes(before.gone, t.gone, t.puff).map(({ after, count }) => ({ after, loud: loud * (count % 2 ? LIGHT : 1) }));
}
