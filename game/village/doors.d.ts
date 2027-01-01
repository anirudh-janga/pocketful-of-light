export interface House { x: number; y: number; r: number; s: number }
export interface Door {
  h: House; c: number; w: number; f: number; z0: number; z1: number; s: number;
  open: number; a: number; v: number; hold: number; said?: number;
}
export type Spot = [x: number, y: number];
interface Walker { x: number; y: number; way: Spot[] | null }
export function makeDoors(houses: { bake: House & { door: number }; mill: House; cottage: House; station: House; own: House }): {
  DOORS: Door[];
  atDoor(d: Door, x: number, y: number): { x: number; y: number };
  ofDoor(d: Door, x: number, y: number): Spot;
  home(d: Door): { x: number; y: number; a: number; act: string; step: Spot };
  through(way: Spot[], x: number, y: number): Spot[];
  shutFor(x: number, y: number, nx: number, ny: number): boolean;
  swing(
    dt: number, folk: (Walker & { hidden: boolean; fade: number })[], me: Walker & { ride: boolean; step: number; goingIn?: boolean },
    sound: (d: Door, loud: number, high: number) => void,
  ): void;
};
export const DOOR_GLSL: string;
