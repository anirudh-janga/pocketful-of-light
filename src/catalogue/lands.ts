import * as THREE from 'three';
import { coverOf } from '../map/colours.ts';
import { firnmere } from '../map/firnmere.ts';
import { Land } from '../map/land.ts';
import { fieldOf, groundMesh, mountainMesh } from '../draw/ground.ts';
import { Meadow, Mirror, NO_SOD, fieldPictures, light } from '../style/index.ts';
import { waterOf } from '../draw/water.ts';
import { trainAt, WAIT } from '../world/timetable.ts';
import type { Entry, Made } from './entry.ts';
// Pieces of the land with nothing standing on them, cut from the real map.
interface Laid { land: Land; group: THREE.Group; meadow: Meadow; box: THREE.Box3; mirror: Mirror | null }
let laid: Laid | null = null;
/** Made once, the first time somebody asks for a piece of land. */
function lay(): Laid {
  if (laid) return laid;
  const land = new Land(firnmere);
  const cover = coverOf(land);
  const pictures = fieldPictures(fieldOf(land), cover);
  const water = waterOf(land, pictures);
  const group = new THREE.Group();
  group.add(groundMesh(land, cover, pictures), mountainMesh(land), water.group);
  laid = { land, group, meadow: new Meadow(group, fieldOf(land), pictures), box: water.box, mirror: null };
  return laid;
}

type Steps = (t: number) => readonly [x: number, z: number];
/** `wide` is how much of it to take in, in units. `walk` is a way past it for somebody on foot. */
export function piece(x: number, z: number, wide: number, high: number, walk?: Steps): Made {
  const l = lay();
  const y = Math.max(0, l.land.at(x, z));
  let act = '';
  const under = (px: number, pz: number): number => Math.max(0, l.land.at(px, pz));
  const feet = light.uFeet.value;
  return {
    object: l.group, keep: true, size: [wide, high, wide], middle: [x, y + high / 2, z], told: [wide * 3, wide * 3, 0],
    floor: under,
    act: (id) => { act = id; },
    drive: (t) => {
      if (act !== 'pass' || !walk) return null;
      const [ax, az] = walk(t);
      const [bx, bz] = walk(t + 1.5);
      return { at: [ax, under(ax, az) + 0.55, az], to: [bx, under(bx, bz) + 0.35, bz] };
    },
    update: (t) => {
      feet.forEach((f, k) => {
        if (act !== 'parts') f.z = 0;
        else {
          const a = t * 0.8 - k * 0.3;
          f.set(x + Math.sin(a) * wide * 0.2, z + Math.sin(a * 2) * wide * 0.12, Math.max(0, 1 - k * 0.2), 0.5);
        }
      });
    },
    view: ({ cam, scene, renderer }) => {
      l.meadow.update(cam);
      (l.mirror ??= new Mirror(renderer, l.box)).update(scene, cam);
    },
    forget: () => feet.forEach((f) => { f.z = 0; }),
  };
}

/** Round the railway at the pace of the train, looking ahead, with only the land in view. */
export function ride(): Made {
  const made = piece(-60, 30, 30, 4);
  const { railway } = lay().land;
  let act = '';
  return {
    ...made, act: (id) => { act = id; },
    drive: (t) => {
      if (act !== 'pass') return null;
      const p = trainAt(railway, WAIT + 20 + t, 0);
      const y = p.y + 0.9;
      return { at: [p.x, y, p.z], to: [p.x + Math.sin(p.turn), y + Math.tan(p.climb), p.z + Math.cos(p.turn)] };
    },
  };
}

// Sod is laid here only, and taken up again: on a flat piece of meadow far from any lane, and at a real lane.
const [SOD_X, SOD_Z] = [-77, 8];
type Laying = readonly [name: string, x: number, z: number, wide: number, sod: readonly [lanes: number, line: number, over: number]];
const SODS: readonly Laying[] = [
  ['By itself', SOD_X, SOD_Z, 1.4, [0, 1e4, 1]],
  ['Into long grass', SOD_X, SOD_Z, 5, [0, SOD_X, 5]],
  ['Beside a lane', -67.6, 9, 3.6, [1, NO_SOD, 1]],
];
function sod(look: number): Made {
  const [, x, z, wide, laid] = SODS[look];
  const made = piece(x, z, wide, 0.2);
  light.uSod.value.set(...laid);
  return { ...made, forget: () => { made.forget?.(); light.uSod.value.set(0, NO_SOD, 1); } };
}

const GROUP = 'Land';
const spot = (id: string, name: string, x: number, z: number, wide: number, high: number, turn: number, more: Partial<Entry> = {}): Entry => ({
  id: `land-${id}`, name, group: GROUP, ground: false, sky: true, from: [turn, 0.32], make: () => piece(x, z, wide, high), ...more,
});
export const LANDS: readonly Entry[] = [
  spot('meadow', 'Grass', -66, 8, 2.6, 0.7, 0.6, {
    from: [0.6, 0.16], acts: [['', 'Sway in the wind'], ['parts', 'Part as somebody walks']],
  }),
  spot('sod', 'Sod', SOD_X, SOD_Z, 1.4, 0.2, 0.6, {
    looks: SODS.map(([name]) => name), acts: [['', 'Stand in the wind'], ['parts', 'Walk over it']], from: [0.35, 0.42],
    about: 'Short, soft and thick. Not in the open world yet: only here, to be looked at first.', make: sod,
  }),
  spot('lane', 'Lane through a meadow', -66.5, 2, 5, 0.6, 0.2),
  spot('shore', 'Lake shore', -35.5, 0, 9, 1, -1.1),
  spot('stream', 'Mountain stream', -98, -43, 9, 2, 0.4),
  spot('river', 'River out of the lake', 14, 40, 16, 2, 0.3),
  spot('mouth', 'Where a river comes in', -4, -16, 16, 2, 0.5),
  spot('ice', 'Tongue of the glacier', -20, -150, 50, 16, 0.2),
  spot('frost', 'Lake freezing over', -30, 0, 26, 3, -1.1, {
    about: 'Ice begins at the shore and grows out over the deep, as far as the days are cold.',
    acts: [['', 'Freeze and thaw'], ['0', 'Open'], ['0.5', 'Half frozen'], ['1', 'Frozen over']],
    make: () => {
      const made = piece(-30, 0, 26, 3);
      let act = '';
      return { ...made, act: (id) => { act = id; }, light: (t) => ({ season: 3, ice: act ? Number(act) : 0.5 - 0.5 * Math.cos(t / 3) }) };
    },
  }),
  spot('slope', 'Meadow into rock and snow', 110, -110, 70, 30, -0.8),
  spot('peak', 'Peaks', -120, -230, 180, 90, 0.4),
  spot('valley', 'The whole valley', 0, 0, 230, 50, 0.5, { from: [0.3, 0.55] }),
];
