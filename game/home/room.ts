import type { Spot } from '../garden/geo.ts';
import type { Place } from '../garden/place.ts';
import type { Walls } from './frames.ts';
// The room in the traveler's house, told as data: what stands in it, and where the frames hang. The studio models it from the same numbers.
const X = 3;
const Y = 2.2;

export const ROOM: Place = {
  from: [-X, -Y],
  to: [X, Y],
  seen: [-4, -2.7, 4, 3.9],
  inner: [-X + 0.05, -Y + 0.02, X - 0.05, Y - 0.05],
  paths: [],
  beds: [],
  water: [],
  wild: [],
  kinds: { room: { flat: true }, table: { round: 0.44 }, chair: { round: 0.17 }, armchair: { round: 0.33 } },
  things: [
    { is: 'room', at: [0, 0] },
    { is: 'table', at: [0.75, 0.15] },
    { is: 'chair', at: [0.05, 0.1], other: true },
    { is: 'chair', at: [0.8, -0.55] },
    { is: 'armchair', at: [1.95, 0.95] },
  ],
  // the bed, the fireplace, the shelves, the chest under the window, the desk
  solid: [
    [-X, 0.35, -1.75, Y],
    [0.15, Y - 0.5, 1.5, Y],
    [1.9, Y - 0.32, X, Y],
    [-X, -0.68, -X + 0.46, 0.68],
    [-X, -2, -X + 0.56, -0.86],
  ],
  start: { at: [1.6, -1.85], way: Math.PI / 2 },
  door: { at: [-0.92, Y - 0.25], near: 0.5 },
};
export const STREET_DOOR: { at: Spot } = { at: [1.6, -Y + 0.1] };
/** Warm light after dark: the fire, and lanterns. */
export const LIGHTS = [
  { x: 0.82, y: 1.6, far: 3.4, strong: 0.8 },
  { x: 0, y: -0.4, far: 6, strong: 0.75 },
];

export const WALLS: Walls = {
  left: -X,
  back: Y,
  frames: [
    { wall: 'back', x: -2.3, z: 1.22, w: 0.62, h: 0.46, out: 0 },
    { wall: 'back', x: -0.17, z: 1.12, w: 0.32, h: 0.42, out: 0 },
    { wall: 'back', x: 0.82, z: 1.36, w: 0.66, h: 0.44, out: 0.262 },
    { wall: 'back', x: 1.63, z: 1.18, w: 0.34, h: 0.44, out: 0 },
    { wall: 'left', x: 1.28, z: 1.2, w: 0.36, h: 0.48, out: 0 },
    { wall: 'left', x: -1.3, z: 1.34, w: 0.5, h: 0.38, out: 0 },
    { wall: 'left', x: -1.3, z: 0.88, w: 0.5, h: 0.38, out: 0 },
  ],
};
