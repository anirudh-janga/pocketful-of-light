import type { Carving } from './carved.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import type { Point } from '../lib/numbers.ts';
import type { Dice } from '../lib/dice.ts';
import type { Level, Shape } from './shape.ts';
import type { Hooks } from './lifecycle.ts';
// How every object in the game is described: a house, a fox, a carriage.
// Only `id`, `name`, `group`, `size` and `recipe` are always needed.

export const METRES = 3; // one unit is about this many
export type Parts = Record<string, Shape>;
export type Pose = Record<string, readonly Mat4[]>;

export type Rooms = readonly [number, number, number, number];

/** The time of year: the season, which may be in between two (2.5 is late autumn), and how much of the lake is ice. */
export interface Year { season: number; ice: number }

/** All that a living or moving thing can notice. It never looks anything up for itself. */
export interface Senses {
  time: number;
  hour: number;
  /** 0 spring, 1 summer, 2 autumn, 3 winter */
  season: number;
  /** is the valley heard, or is it hushed? */
  sound: boolean;
  /** where you are, if you are near enough to matter */
  visitor: Point | null;
  ground(x: number, z: number): number;
  /** may it stand here? */
  dry(x: number, z: number): boolean;
  /** true if nothing stands there that would be in the way of somebody small */
  free(x: number, z: number): boolean;
  /** how far it is to the lake's shore; below 0 is water */
  lake(x: number, z: number): number;
  /** where everybody else who moves about is, and itself among them, so that nobody walks through another */
  others: readonly Mat4[];
  /** a spot along the railway, `back` units behind the front of the train */
  rail(back: number): RailSpot;
  /** what the owner has asked to see in the catalogue, or '' */
  act: string;
}
export interface RailSpot { x: number; y: number; z: number; turn: number; climb: number; gone: number; speed: number }
/** A summer morning on flat, dry ground with nobody about: what is noticed where there is no world. */
export const CALM: Senses = {
  time: 0, hour: 11, season: 1, sound: true, visitor: null, act: '', ground: () => 0, dry: () => true, free: () => true,
  lake: () => 99, others: [], rail: () => ({ x: 0, y: 0, z: 0, turn: 0, climb: 0, gone: 0, speed: 0 }),
};

/** What a thing can ask of the world when it is used. */
export type Wish = 'hour' | 'season' | 'sound' | 'map';

/** What is heard from a thing now and then: single calls, from a real recording. */
export interface Voice {
  /** the recording in public/sound/, without its ending */
  calls: string;
  /** how loud it is when you stand beside it */
  loud: number;
  /** whose calls it may answer, by `id` */
  answers: readonly string[];
  /** how high above its foot it is heard from, in units */
  high?: number;
  /** for what is only heard when you use it, such as a bell: seconds after that, and how hard each stroke is */
  rung?: readonly (readonly [after: number, hard: number])[];
}

/** Something you can do to a thing when you are close to it, by a tap or with E. */
export interface Use<State = unknown> {
  /** what the button says, or null if there is nothing to do just now */
  text(state: State): string | null;
  /** pure: how it is afterwards */
  act(state: State): State;
  /** pure: how it is after a tap from too far away to touch it. Without this, nothing happens */
  call?(state: State): State;
  /** how near you have to be to its middle, in units */
  near: number;
  /** its middle, from where it stands, and how large it is to tap */
  middle: V3;
  round: number;
  /** how far over its middle the label stands, for what has a face to keep clear */
  over?: number;
  /** what using it asks of the whole world, as a clock does of the hour */
  wish?: Wish;
  /** only from the side it faces, as with a cow in her stall */
  front?: boolean;
}

export interface Placement {
  thing: string;
  look: number;
  seed: number;
  at: Mat4;
  /** which one in a row it is: the third carriage, the second cow */
  index: number;
}

export interface Thing<State = unknown> {
  id: string;
  name: string;
  group: string;
  /** the place or the railway it belongs to, if it is found only there */
  place?: string;
  /** in metres, from the real thing, with the source in test/standards.ts */
  size: { long?: number; wide?: number; high?: number };
  looks?: readonly string[];
  /** how many different ones there are of each look; the rest share their shapes */
  variants?: number;
  /** pure: the same look, seed and level always give the same shape */
  recipe(look: number, seed: number, level: Level, carving?: Carving): Parts;
  /** fetches the shape made in Blender that the recipe is handed, if it has one: only when the first is about to be drawn */
  carving?(): Promise<Carving>;

  acts?: readonly (readonly [id: string, name: string])[];
  start?(seed: number, at: Mat4, index: number): State;
  /** pure for whoever looks on: what it does next */
  step?(state: State, senses: Senses, dt: number): State;
  /** where it has got to. Things without it stay where they were put */
  where?(state: State, senses: Senses): Mat4;
  /** where its moving parts are. Things without it hold still */
  pose?(state: State, senses: Senses): Pose;

  /** true if it lives on the water: the catalogue shows it on a small pool */
  floats?: boolean;
  /** what you can do with it */
  use?: Use<State>;
  /** its voice, if this look of it has one */
  voice?(look: number): Voice | null;

  /** how much of it there is at this time of year, from 0 to 1. Things without it are always there */
  about?(look: number, year: Year): number;

  /** for a home: how far the lamp in each of its rooms is turned up at an hour, 0 or 1. `index` is which home it is.
   * The windows of a room are marked with `pane` (src/style/paint.ts), and the crowd turns a lamp up little by little */
  lights?(index: number, hour: number, season: number): Rooms;

  /** a chimney: where the smoke comes out of it, and how strongly the fire below burns at an hour, 0 to 1 */
  hearth?: { at(seed: number): V3; burns(index: number, hour: number, season: number): number };

  /** where it belongs: it asks to be told as the world is built */
  joins?: Hooks;
  /** a room lit by its own lamps, from one corner to the other, in units */
  room?: readonly [low: V3, high: V3];
  /** how far from its middle you cannot walk, in units */
  solid?: number;
  /** low walls and fences you cannot walk through, each from one end to the other, from where it stands */
  walls?: readonly (readonly [ax: number, az: number, bx: number, bz: number])[];
}

/** A house's own dice from where it stands. */
export const seedAt = (x: number, z: number): number => Math.abs(Math.round(x * 97 + z * 7919)) + 1;
export type { Dice };

/** The shape of a thing, with whatever its recipe needs fetched first. */
export const shaped = async (thing: Thing, look: number, seed: number, level: Level): Promise<Parts> =>
  thing.recipe(look, seed, level, await thing.carving?.());
