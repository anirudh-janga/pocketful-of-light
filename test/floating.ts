import type { Pose, Senses, Thing } from '../src/core/thing.ts';
import { LEVELS } from '../src/core/shape.ts';
import type { Level } from '../src/core/shape.ts';
import type { Parts } from '../src/core/thing.ts';
import { STILL, apply } from '../src/lib/matrix.ts';
import type { Mat4 } from '../src/lib/matrix.ts';
import { things } from '../src/things/index.ts';
import { must } from './say.ts';
import { Heap, TOUCH } from './touching.ts';
import type { Loose } from './touching.ts';
// Nothing floats: every piece of every thing touches the rest of it, or the ground. At rest at each level
// of detail, and with all its detail in every act.

/** How many dots tall a thing can look while this is all there is of it. A gap finer than a dot cannot be seen. */
const DOTS: Record<Level, number> = { 1: 60, 2: 320, 3: 1200, 4: Infinity };

/** Still to be mended, one to a line. A name comes off this list with its mend, and no new one goes on. */
const WAITING: readonly string[] = [
  'station',
  'farmhouse',
  'barn',
  'clock',
  'weather-house',
  'chapel',
  'footbridge',
  'lamp',
  'maple',
  'birch',
  'larch',
  'spruce',
  'flower-cornflower',
  'flower-clover',
  'flower-gentian',
  'flower-edelweiss',
  'flower-forget-me-not',
  'fox',
  'burrow',
  'hare',
];

function heapOf(parts: Parts, pose: Pose | null, level: Level): Heap {
  const heap = new Heap();
  for (const [name, { solid, leaves }] of Object.entries(parts)) {
    for (const m of pose ? (pose[name] ?? []) : [STILL]) {
      if (solid) heap.add(solid.position, m, solid.upTo[level - 1] * 3);
      for (let i = 0; leaves && i < leaves.upTo[level - 1]; i += 6) {
        const [x, y, z] = leaves.position.subarray(i * 3, i * 3 + 3);
        heap.cards.push({ at: apply(m, [x, y, z]), size: Math.hypot(leaves.card[i * 3], leaves.card[i * 3 + 1]) / Math.SQRT2 });
      }
    }
  }
  return heap;
}

const senses = (act: string, time: number): Senses => ({
  time, hour: 11, season: 1, visitor: null, act, ground: () => 0, dry: () => true, free: () => true, lake: () => -9, others: [],
  rail: () => ({ x: 0, y: 0, z: 0, turn: 0, climb: 0, gone: time * 1.3, speed: act ? 0 : 1.3 }),
});
/** How it is held a little way into an act, brought back to the middle if it has walked off. */
function posed(thing: Thing, act: string, seconds: number): Pose | null {
  let state = thing.start?.(7, STILL as Mat4, 0);
  for (let t = 0; t < seconds; t += 0.1) state = thing.step?.(state, senses(act, t), 0.1) ?? state;
  return thing.pose?.(state, senses(act, seconds)) ?? null;
}
const say = (list: readonly Loose[]): string => list.length && `${list.length} loose: ${list.slice(0, 3).map(({ what, middle, size }) =>
  `${what} at ${middle.map((v) => v.toFixed(2)).join(' ')}, ${Math.round(Math.max(...size) * 3000)} mm`).join('; ')}` || '';

for (const thing of things().all()) {
  const carving = await thing.carving?.();
  const ground = thing.floats ? 'water' : 0;
  const found: string[] = [];
  for (let look = 0; look < (thing.looks?.length ?? 1); look++) {
    const parts = thing.recipe(look, 7, 4, carving);
    const high = (thing.size.high ?? thing.size.wide ?? thing.size.long ?? 1) / 3;
    for (const level of LEVELS) {
      const list = heapOf(parts, posed(thing, '', 0), level).loose(ground, Math.max(TOUCH, high / DOTS[level]));
      if (list.length) found.push(`look ${look}, level ${level}: ${say(list)}`);
    }
    if (look || !thing.pose) continue;
    for (const [act] of thing.acts ?? [['']]) {
      for (const seconds of [0.7, 3.1]) {
        const list = heapOf(parts, posed(thing, act, seconds), 4).loose(ground);
        if (list.length) found.push(`${act || 'by itself'} after ${seconds} s: ${say(list)}`);
      }
    }
  }
  if (WAITING.includes(thing.id)) must(`${thing.id} no longer floats, so it can come off the list in test/floating.ts`, found.length > 0);
  else must(`nothing floats in ${thing.id}`, !found.length, found.join(' | '));
}

// The check itself: it finds a box that hangs, whatever is around it, and leaves alone what is held.
const cube = (x: number, y: number, z: number, r = 0.5): number[] => {
  const p = (k: number): number[] => [x + (k & 1 ? r : -r), y + (k & 2 ? r : -r), z + (k & 4 ? r : -r)];
  return [[0, 1, 3], [0, 3, 2], [4, 7, 5], [4, 6, 7], [0, 5, 1], [0, 4, 5], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]].flat().flatMap(p);
};
const many = (boxes: readonly number[][], ground: number | null = 0): number => {
  const heap = new Heap();
  for (const b of boxes) heap.add(b, STILL);
  return heap.loose(ground).length;
};
must('a box on the ground is held', many([cube(0, 0.5, 0)]) === 0);
must('a box over a gap of 6 mm floats', many([cube(0, 0.5, 0), cube(0, 1.502, 0)]) === 1);
must('a box that rests on another is held', many([cube(0, 0.5, 0), cube(0.7, 1.5, 0.3)]) === 0);
must('a bar right through a box is held', many([cube(0, 0.5, 0), cube(0.45, 0.5, 0, 0.1)]) === 0);
must('two that hold only each other float', many([cube(0, 0.5, 0), cube(0, 3, 0), cube(0, 4, 0)]) === 1);
must('what is shut away inside is not seen', many([cube(0, 0.5, 0), cube(0, 0.5, 0, 0.1)]) === 0);
must('what flies needs no ground, but holds together', many([cube(0, 5, 0), cube(0, 5.7, 0, 0.1)], null) === 1);
