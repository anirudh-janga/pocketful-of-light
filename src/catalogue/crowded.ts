import * as THREE from 'three';
import type { Senses, Thing } from '../core/thing.ts';
import { CALM, METRES } from '../core/thing.ts';
import { Store } from '../detail/store.ts';
import { Crowd } from '../draw/crowd.ts';
import type { Drawn } from '../draw/crowd.ts';
import { STILL } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { dressed, light } from '../style/index.ts';
import { ADMITTED } from '../world/admitted.ts';
import { SPEED } from '../world/timetable.ts';
import type { Entry, Made } from './entry.ts';
import { Patch, dryOn, heightOf } from './ground.ts';
// Shows things by the very same path as the open world: made by the same makers, blended
// by the same crowd. If it looks right here, it looks right there.
let store: Store | null = null;
export const shapes = (): Store => (store ??= new Store());

/** A small crowd of its own, for whoever wants to draw a few things. */
export function crowdOf(list: (t: number) => Iterable<Drawn>): Made & { crowd: Crowd } {
  const crowd = new Crowd(shapes());
  return {
    crowd, object: crowd.group,
    detail: (level) => { crowd.fixed = level; },
    view: ({ cam, high, dt, t, hour, season }) => crowd.draw(lampLit(list(t), hour, season), cam, high, dt),
    ready: async () => {
      await shapes().settled();
      crowd.welcome();
    },
  };
}

/** Homes light their lamps by the hour on the stage, each as its place in the row says. */
function* lampLit(list: Iterable<Drawn>, hour: number, season: number): Generator<Drawn> {
  let index = 0;
  for (const d of list) yield d.thing.lights ? { ...d, lights: d.thing.lights(index++, hour, Math.round(season) % 4) } : d;
}

/** What a thing senses on an empty stage: the ground that was chosen, and rails that run on for ever. */
function stageSenses(t: number, act: string, room: number, ground = ''): Senses {
  const running = act !== 'station';
  return {
    ...CALM, time: t, hour: 9, visitor: act === 'watch' || act === 'pet' ? [0, room * 2] : null, act, ground: heightOf(ground),
    dry: (x, z) => Math.hypot(x, z) < room && dryOn(ground, x, z),
    lake: () => -9,
    rail: () => ({ x: 0, y: 0, z: 0, turn: 0, climb: 0, gone: running ? t * SPEED : 0, speed: running ? SPEED : 0 }),
  };
}

/** Somebody walking to and fro through it, as your own steps are left behind you in the world. */
function tread(t: number, on: boolean): void {
  light.uFeet.value.forEach((f, k) => {
    const a = t * 0.8 - k * 0.3;
    f.set(Math.sin(a) * 0.9, Math.sin(a * 2) * 0.22, on ? Math.max(0, 1 - k * 0.2) : 0, 0.5);
  });
}

/** Still water, for whatever floats. */
export function pool(round: number): THREE.Mesh {
  const water = dressed(new THREE.CircleGeometry(round, 72).rotateX(-Math.PI / 2), { color: '#5aa5c4' }, false);
  water.castShadow = false;
  return water;
}

/** How high it is as it is drawn, for a thing whose looks are not all as high as each other. */
function tallness(thing: Thing, look: number, seed: number): number {
  let top = 0;
  for (const { solid, leaves } of Object.values(thing.recipe(look, seed, 1))) {
    for (const list of [solid?.position, leaves?.position]) for (let i = 1; i < (list?.length ?? 0); i += 3) top = Math.max(top, list![i]);
  }
  return top;
}

export function showThing(thing: Thing, look: number, seed = 7): Made {
  const { long = 0, wide = 0, high = 0 } = thing.size;
  const across = long || wide ? Math.max(long, wide) : high * 2; // a clump, when nobody says
  const roams = !!thing.step && !!thing.where;
  const room = Math.max(long, 0.6) / METRES * 2;
  let state = thing.start?.(7, STILL, 1);
  let act = '';
  let ground = '';
  let patch: Patch | null = null;
  let real: Mat4 = STILL;
  const walked = !!thing.acts?.some(([id]) => id === 'walk') && !thing.step;
  const one: { -readonly [K in keyof Drawn]: Drawn[K] } = { thing, look, seed, at: STILL, pose: null };
  const place = (t: number): void => {
    const s = stageSenses(t, act, room, ground);
    if (!roams) return void (one.pose = thing.pose?.(state, s) ?? null);
    real = thing.where!(state, s);
    const at = [...real];
    at[13] -= heightOf(ground)(real[12], real[14]);
    [at[12], at[14]] = [0, 0]; // held over one spot, so that you can stay close
    patch?.lay(ground, real[12], real[14]);
    one.at = at;
    one.pose = thing.pose?.(state, s) ?? null;
  };
  place(0);
  const body = [across / METRES, high / METRES || (thing.carving ? 0 : tallness(thing, look, seed)), across / METRES] as const;
  const made = crowdOf(() => [one]);
  if (thing.floats) made.object.add(pool(across / METRES * 2.4));
  const walks = roams && feels(thing, state, stageSenses(0, '', room));
  return {
    ...made, told: [long, wide, high],
    size: body,
    act: (id) => { act = id; },
    stand: walks ? (id) => {
      ground = id;
      if (!patch) made.object.add((patch = new Patch(Math.max(1, across / METRES * 2.2))).group);
      patch.lay(ground, real[12], real[14]);
    } : undefined,
    being: () => ({ thing, at: real, pose: one.pose, height: heightOf(ground) }),
    floor: walks ? (x, z) => heightOf(ground)(real[12] + x, real[14] + z) - heightOf(ground)(real[12], real[14]) - (ground ? 0 : 99) : undefined,
    update: (t, dt) => {
      if (thing.step) state = thing.step(state, stageSenses(t, act, room, ground), dt);
      place(t);
      if (walked) tread(t, act === 'walk');
    },
    forget: () => {
      if (walked) tread(0, false);
      patch?.forget();
      made.crowd.forget();
    },
  };
}

/** Does it stand on the ground? Boats and trains go by something else. */
const feels = (thing: Thing, state: unknown, senses: Senses): boolean =>
  thing.where!(state, senses)[13] !== thing.where!(state, { ...senses, ground: () => 1 })[13];

export const entryOf = (thing: Thing): Entry => ({
  id: thing.id, name: thing.name, group: thing.group, shelf: thing.place, stands: ADMITTED[thing.id] ?? 'drawing',
   from: thing.group === 'Flowers' ? [0.6, 0.6] : undefined, looks: thing.looks,
  acts: thing.acts, make: (look) => showThing(thing, look),
});

/** A line of the same thing, each one further off than the last. */
export function rowOf(thing: Thing, many: number, apart: number): Made {
  const spots: Mat4[] = Array.from({ length: many }, (_, k) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, k * apart * 0.35, 0, -(k ** 1.6) * apart, 1]);
  const list = spots.map((at, k): Drawn => ({ thing, look: 0, seed: k + 1, at, pose: null }));
  const made = crowdOf(() => list);
  return { ...made, forget: () => made.crowd.forget() };
}
