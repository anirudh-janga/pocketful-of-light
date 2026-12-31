import type { Point } from '../lib/numbers.ts';
// The map: a description of a piece of the island. It never changes while you play.
// Everything here is chosen by hand; rules in this folder work out the rest.
export interface StreamPlan {
  name: string;
  /** from its spring or glacier down to the lake, or from the lake to the sea */
  course: readonly Point[];
  /** half its width, in units */
  half: number;
  leaves?: boolean;
}
export interface LanePlan { name: string; course: readonly Point[]; homes: number }
/** Somewhere on the line that every train stops. `at` is where the front of the engine comes to rest. */
export interface HaltPlan { name: string; at: Point }
export interface View { id: string; name: string; at: Point; look: Point }

export interface MapPlan {
  id: string;
  name: string;
  /** the ground that can be walked, as a square with its middle at 0, 0 */
  wide: number;
  /** height of the land before any water, railway or town */
  terrain(x: number, z: number): number;
  /** how much of a spot is glacier, 0 to 1 */
  ice(x: number, z: number): number;
  /** how far from the lake's shore; below 0 is water */
  lake(x: number, z: number): number;
  streams: readonly StreamPlan[];
  /** the loop of railway, seen from above. Its height is worked out */
  railway: readonly Point[];
  station: Point;
  /** the smaller stops, in the order the train comes to them after the station */
  halts: readonly HaltPlan[];
  landmark: Point;
  /** where the names are written on the map you open */
  names: { lake: Point; ice: Point };
  lanes: readonly LanePlan[];
  views: readonly View[];
}
