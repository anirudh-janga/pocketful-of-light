import { GROUPS } from '../../legacy/catalogue/entries.js';
import { lampMat, windowMat } from '../../legacy/mats.js';
import { setGround } from '../../legacy/solid.js';
import type { Entry, Made } from './entry.ts';
// The drawings of the first game. They stay to be looked at until each has been drawn
// again, with more detail, in src/things. Nothing else in src may read them.
setGround(() => 0);
const day = lampMat.color.clone().set('#efe6c8');
const night = lampMat.color.clone().set('#ffe0a0').multiplyScalar(1.5);

export const lightOldLamps = (lamp: number): void => {
  windowMat.emissiveIntensity = lamp;
  lampMat.color.copy(day).lerp(night, lamp);
};
export const OLD: readonly Entry[] = GROUPS.flatMap((g) => g.entries.map((e): Entry => ({
  ...e, id: `old-${e.id}`, group: `First game: ${g.name.toLowerCase()}`,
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
