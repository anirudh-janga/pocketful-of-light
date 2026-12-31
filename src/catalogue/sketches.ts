import { GROUPS } from '../../legacy/catalogue/entries.js';
import { lampMat, windowMat } from '../../legacy/mats.js';
import { setGround } from '../../legacy/solid.js';
import type { Entry, Made } from './entry.ts';
// Sketches: everything on the island that has yet to be drawn in full detail. Each stays until
// it has been drawn again in src/things. Nothing else in src may read legacy/.
setGround(() => 0);
const day = lampMat.color.clone().set('#efe6c8');
const night = lampMat.color.clone().set('#ffe0a0').multiplyScalar(1.5);

export const lightOldLamps = (lamp: number): void => {
  windowMat.emissiveIntensity = lamp;
  lampMat.color.copy(day).lerp(night, lamp);
};

/** Sketches that have been drawn again, and what took their place. They are listed once, as the new one. */
const DONE: Readonly<Record<string, string>> = {
  'animal-cow': 'cow', 'animal-fox': 'fox', 'animal-duck': 'duck', 'animal-rabbit': 'rabbit', 'animal-sheep': 'sheep',
  'tree-spruce': 'spruce', 'tree-larch': 'larch',
  'tree-birch': 'birch', 'tree-maple': 'maple', track: 'track', footbridge: 'footbridge',
  'flower-foxglove': 'flower-foxglove', 'flower-lupin': 'flower-lupin', 'flower-cornflower': 'flower-cornflower',
  'flower-cowslip': 'flower-cowslip', 'flower-clover': 'flower-clover', 'flower-gentian': 'flower-gentian',
  'flower-edelweiss': 'flower-edelweiss',
};
/** Two that would share a name with something else. */
const CALLED: Readonly<Record<string, string>> = { platform: 'platforms' };
const NAMES: Readonly<Record<string, string>> = { platform: 'Platforms of seven places' };
const GROUP: Readonly<Record<string, string>> = { 'Whole trains': 'Trains', 'Engines and carriages': 'Trains' };

/** Links from before still lead to the right thing. */
export function moved(id: string): string {
  const plain = id.replace(/^old-/, '');
  return id === plain ? (DONE[id] ?? id) : (CALLED[plain] ?? DONE[plain] ?? plain);
}
/** Every link from before, whether or not its sketch is still here. */
export const OLD_LINKS: readonly string[] = GROUPS.flatMap((g) => g.entries.flatMap(({ id }) =>
  (moved(id) === id ? [`old-${id}`] : [`old-${id}`, id])));
export const SKETCHES: readonly Entry[] = GROUPS.flatMap((g) => g.entries.filter((e) => !DONE[e.id]).map((e): Entry => ({
  ...e, id: CALLED[e.id] ?? e.id, name: NAMES[e.id] ?? e.name, group: GROUP[g.name] ?? g.name, stands: 'sketch',
  shelf: g.name === 'Whole trains' ? g.name : e.shelf,
  make: (look) => {
    const { view, act, body, eye, exact, ...m } = e.make(look);
    const told = body ?? (m.size && !exact ? null : undefined);
    return {
      ...m, size: m.size as Made['size'], middle: m.middle as Made['middle'], look: m.look as Made['look'],
      eye: eye && [eye.x, eye.y, eye.z],
      told: told === undefined ? undefined : told ? [told.x * 3, told.z * 3, told.y * 3] : [0, 0, 0],
      view: view && (({ cam }) => view.call(m, cam)),
      act: act && ((id) => act.call(m, id) as Partial<Made> | void),
    };
  },
})));
