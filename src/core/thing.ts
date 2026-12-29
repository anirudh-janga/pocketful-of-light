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

/** The time of year: the season, which may be in between two (2.5 is late autumn), and how much of the lake is ice. */
export interface Year { season: number; ice: number }

/** All that a living or moving thing can notice. It never looks anything up for itself. */
export interface Senses {
  time: number;
  hour: number;
  /** where you are, if you are near enough to matter */
  visitor: Point | null;
  ground(x: number, z: number): number;
  /** may it stand here? */
  dry(x: number, z: number): boolean;
  /** a spot along the railway, `back` units behind the front of the train */
  rail(back: number): RailSpot;
  /** what the owner has asked to see in the catalogue, or '' */
  act: string;
}
export interface RailSpot { x: number; y: number; z: number; turn: number; climb: number; gone: number; speed: number }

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
  recipe(look: number, seed: number, level: Level): Parts;

  /** its shape is a file made elsewhere; `apart` names the parts that belong to a second vehicle */
  model?: { file: string; apart: Readonly<Record<string, readonly string[]>> };

  acts?: readonly (readonly [id: string, name: string])[];
  start?(seed: number, at: Mat4, index: number): State;
  /** pure for whoever looks on: what it does next */
  step?(state: State, senses: Senses, dt: number): State;
  /** where it has got to. Things without it stay where they were put */
  where?(state: State, senses: Senses): Mat4;
  /** where its moving parts are. Things without it hold still */
  pose?(state: State, senses: Senses): Pose;

  /** how much of it there is at this time of year, from 0 to 1. Things without it are always there */
  about?(look: number, year: Year): number;

  /** where it belongs: it asks to be told as the world is built */
  joins?: Hooks;
  /** a room lit by its own lamps, from one corner to the other, in units */
  room?: readonly [low: V3, high: V3];
  /** how far from its middle you cannot walk, in units */
  solid?: number;
}

/** A house's own dice from where it stands. */
export const seedAt = (x: number, z: number): number => Math.abs(Math.round(x * 97 + z * 7919)) + 1;
export type { Dice };
