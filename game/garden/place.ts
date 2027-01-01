import type { Spot } from './geo.ts';
// What a garden is, told as data. The engine reads this, and knows no garden by name.

/** A shape on the ground: a line of some width, or a round patch. Patches that touch flow into one another. */
export interface Line {
  along: Spot[];
  wide: number;
}
export interface Round {
  at: Spot;
  r: number;
}
/** A bed, and the flowers that stand in it when you first come. */
export interface Bed extends Round {
  with?: string[];
  /** How much of it is filled, from 0 to 1: all of it if left out. */
  thin?: number;
}
export interface Thing {
  /** Names its picture. */
  is: string;
  at: Spot;
  /** Its picture is turned over, so that the same thing is not seen twice. */
  other?: boolean;
  size?: number;
}
/** What is known of a thing wherever it stands. */
export interface Kind {
  /** Nobody walks nearer to its middle than this. */
  round?: number;
  /** Or nobody walks into this box: from its middle to the left, the front, the right and the back. */
  box?: readonly [number, number, number, number];
  /** You can walk on it, even over water. */
  deck?: readonly [number, number, number, number];
  /** From the spot it is put down at to its middle, if that is somewhere else. */
  mid?: Spot;
  /** Lies flat, so everybody is drawn over it. */
  flat?: boolean;
  /** Gives light after dark: where the lamp is, how far it reaches, how strong it is. */
  lamp?: readonly [x: number, y: number, z: number, far: number, strong: number];
  /** Leans away from whoever walks through it. */
  bends?: boolean;
  /** Turns thin when you are behind it. */
  tall?: boolean;
}
export interface Place {
  /** The corner at the left front, and the one at the right back. */
  from: Spot;
  to: Spot;
  /** You can walk and plant inside this. */
  inner: readonly [number, number, number, number];
  paths: Line[];
  beds: Bed[];
  water: Round[];
  /** Flowers that grow by themselves when you first come, in the lawn or in the water. */
  wild: Bed[];
  /** Indoors: how far the picture of the room reaches, as the eye sees it: left, bottom, right, top. */
  seen?: readonly [number, number, number, number];
  /** Where rabbits live. */
  rabbits?: readonly Spot[];
  kinds: Record<string, Kind>;
  /** Boxes nobody walks into, besides the things: left, front, right, back. */
  solid?: readonly (readonly [number, number, number, number])[];
  things: Thing[];
  /** Where you come in, and the way you face. */
  start: { at: Spot; way: number };
  /** Where a door is, and how near you have to be. */
  door: { at: Spot; near: number };
}
