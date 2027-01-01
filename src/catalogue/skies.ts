import * as THREE from 'three';
import { moonAt, sunAt, TILT } from '../style/hours.ts';
import { stand } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
import type { Registry } from '../core/registry.ts';
import { SEASONS } from '../world/state.ts';
import type { Drawn } from '../draw/crowd.ts';
import { Smoke } from '../draw/smoke.ts';
import { crowdOf, rowOf } from './crowded.ts';
import type { Act, Entry, Made } from './entry.ts';
// Light, sky and seasons, each by itself. They have no shape of their own, so they are
// shown on plain white shapes, or by looking up.
const GROUP = 'Light, sky and seasons';

/** Plain white things for light to fall on. */
export function whites(): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: '#e9e4da', shadowSide: THREE.FrontSide });
  const add = (shape: THREE.BufferGeometry, x: number, y: number, z: number): void => {
    const mesh = new THREE.Mesh(shape, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  };
  add(new THREE.SphereGeometry(0.5, 40, 28), -1.2, 0.5, 0.3);
  add(new THREE.BoxGeometry(0.9, 0.9, 0.9), 0, 0.45, 0);
  add(new THREE.ConeGeometry(0.45, 1.4, 40), 1.2, 0.7, 0.3);
  add(new THREE.CylinderGeometry(3, 3, 0.04, 80), 0, -0.02, 0);
  return g;
}
const SHAPES = [3, 1.4, 3] as const;
const sweep = (from: number, to: number, seconds: number) => (t: number): number => from + ((t % seconds) / seconds) * (to - from);

/** The white shapes in a light that goes by itself. */
const lit = (light: Made['light']) => (): Made => ({ object: whites(), size: SHAPES, told: [0, 0, 0], light });

const ways = (dir: V3): readonly [number, number] => [Math.atan2(dir[0], dir[2]), Math.asin(dir[1])];
/** Looks up at one place in the sky. */
function up(way: V3, light?: Made['light']): Made {
  return { object: new THREE.Group(), eye: [0, 0.55, 0], look: ways(way), size: [1, 1, 1], told: [0, 0, 0], light };
}
const seasonActs: readonly Act[] = [['', 'The whole year'], ...SEASONS.map((s, k): Act => [`${k}`, s])];

/** Trees and a home in every season. */
function year(things: Registry): Made {
  let act = '';
  const all = [
    ['farmhouse', 0, 0, -1.5, 0.3], ['maple', 0, 4.2, 0.6, 0], ['spruce', 0, -4.6, -1, 0], ['spruce', 0, -5.6, 1, 2],
  ] as const;
  const list = all.map(([id, look, x, z, turn], k) => ({ thing: things.get(id), look, seed: k + 3, at: stand(x, 0, z, turn), pose: null }));
  const made = crowdOf(() => list);
  return {
    ...made, size: [11, 4.4, 6], told: [0, 0, 0], act: (id) => { act = id; }, forget: () => made.crowd.forget(),
    light: (t) => ({ season: act ? Number(act) : (1 + t / 5) % 4 }),
  };
}

/** Homes with a fire in their stoves, by the hour or for ever. */
function smoking(list: readonly Drawn[], always = (): boolean => false): Made {
  const made = crowdOf(() => list);
  const smoke = new Smoke(list.map(({ thing, seed, at }, index) => ({ thing, seed, at, index })));
  const stage = new THREE.Group().add(made.object, smoke.mesh);
  return {
    ...made, object: stage,
    view: (seen) => {
      made.view!(seen);
      smoke.update(always() ? 17.9 : seen.hour, Math.round(seen.season) % 4, seen.dt);
    },
    forget: () => {
      made.crowd.forget();
      smoke.forget();
    },
  };
}

/** Eight homes on a level floor, as evening comes and goes. */
function street(things: Registry, season: number): Made {
  let act = '';
  const list = Array.from({ length: 8 }, (_, k): Drawn => (
    { thing: things.get('farmhouse'), look: k % 4, seed: (k % 2) + 1, at: stand((k % 4) * 6 - 9, 0, k < 4 ? 0 : -8, 0.1 * (k % 3) - 0.1), pose: null }));
  const made = smoking(list);
  return {
    ...made, size: [22, 3.6, 12], told: [0, 0, 0], act: (id) => { act = id; },
    light: (t) => (act ? { season } : { season, hour: sweep(17, 26, 30)(t) % 24 }),
  };
}

export const skies = (things: Registry): Entry[] => [
  { id: 'light-day', name: 'Light through the day', group: GROUP, looks: SEASONS, from: [0.3, 0.35], ground: false,
    about: 'One day in twenty seconds. In winter the sun stays low and the day is short.',
    make: (k) => lit((t) => ({ hour: sweep(3, 23, 20)(t), season: k }))() },
  { id: 'light-shade', name: 'Light and shade', group: GROUP, from: [0.3, 0.3], ground: false, make: lit(undefined),
    about: 'Shade is lit by the sky, so it is blue and never black. Try each hour.' },
  { id: 'light-shadow', name: 'Shadows', group: GROUP, looks: SEASONS, from: [0, 1.2], ground: false,
    about: 'Seen from above: long at both ends of the day, short at noon, and longer in winter.',
    make: (k) => lit((t) => ({ hour: sweep(6, 18.5, 16)(t), season: k }))() },
  { id: 'sky-sun', name: 'Sun', group: GROUP, inside: true, ground: false, sky: true, acts: [['', 'Rise and set'], ['still', 'Stand still']],
    make: () => {
      let act = '';
      return { ...up(sunAt(6.2, TILT[1]), (t) => ({ hour: act ? 6.2 : sweep(4.6, 8, 16)(t), season: 1 })), act: (id) => { act = id; } };
    } },
  { id: 'sky-moon', name: 'Moon', group: GROUP, inside: true, ground: false, sky: true, hour: 22, make: () => up(moonAt(22)) },
  { id: 'sky-stars', name: 'Stars', group: GROUP, inside: true, ground: false, hour: 23, make: () => up([0.3, 0.75, -0.6]) },
  { id: 'sky-clouds', name: 'Fair-weather clouds', group: GROUP, inside: true, ground: false, sky: true, make: () => up([0.7, 0.27, 0.66]) },
  { id: 'sky-dome', name: 'The sky through the day', group: GROUP, inside: true, ground: false, sky: true,
    make: () => up([0.96, 0.2, 0.2], (t) => ({ hour: sweep(3, 23, 24)(t) })) },
  { id: 'light-mist', name: 'Mist and distance', group: GROUP, from: [0.1, 0.1], hour: 6.6,
    about: 'Things further off take on the colour of the air. In the morning it is thickest.',
    make: () => ({ ...rowOf(things.get('spruce'), 14, 4), size: [6, 5, 8], middle: [1, 2.5, 0], told: [0, 0, 0] }) },
  { id: 'light-lamps', name: 'Lamplight', group: GROUP, hour: 22.5, from: [0.5, 0.12],
    make: () => {
      const list = [
        { thing: things.get('farmhouse'), look: 0, seed: 3, at: stand(0, 0, -2, 0.2), pose: null },
        { thing: things.get('lamp'), look: 0, seed: 1, at: stand(2.6, 0, 1.6, TAU / 8), pose: null },
      ];
      const made = crowdOf(() => list);
      return { ...made, size: [7, 3.6, 5], told: [0, 0, 0], forget: () => made.crowd.forget() };
    } },
  { id: 'light-homes', name: 'Evening comes home', group: GROUP, looks: SEASONS, from: [0.25, 0.3], hour: 19,
    acts: [['', 'From five until two in half a minute'], ['still', 'By the hour you choose']],
    about: 'Each home keeps its own hours: the kitchen first, then the parlour, then upstairs. Late at night one is still awake.',
    make: (k) => street(things, k) },
  { id: 'smoke', name: 'Chimney smoke', group: GROUP, from: [0.35, 0.2], ground: false, hour: 20.6, acts: [['', 'Always burning'], ['hour', 'By the hour']],
    about: 'It rises fast while it is hot, then slower, and drifts away with the wind that bends the grass.',
    make: () => {
      let act = '';
      const made = smoking([{ thing: things.get('farmhouse'), look: 0, seed: 1, at: stand(0, 0, 0), pose: null }], () => !act);
      return { ...made, size: [5, 5, 4], told: [0, 0, 0], act: (id) => { act = id; } };
    } },
  { id: 'seasons', name: 'The year', group: GROUP, from: [0.3, 0.12], acts: seasonActs, make: () => year(things) },
];
