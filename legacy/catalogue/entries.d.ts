import type { Object3D, PerspectiveCamera, Vector3 } from 'three';
// What the drawings of the first game look like from TypeScript.
export type Act = readonly [id: string, name: string];
export interface OldMade {
  object: Object3D;
  update?(t: number, dt: number): void;
  act?(id: string): object | void;
  view?(cam: PerspectiveCamera): void;
  forget?(): void;
  acts?: readonly Act[];
  size?: readonly number[];
  middle?: readonly number[];
  exact?: boolean;
  body?: Vector3;
  eye?: Vector3;
  look?: readonly number[];
}
export interface OldEntry {
  id: string; name: string; group: string; shelf?: string; looks?: readonly string[]; acts?: readonly Act[];
  hour?: number; ground?: boolean; from?: readonly [number, number]; inside?: boolean;
  make(look: number): OldMade;
}
export const GROUPS: readonly { id: string; name: string; entries: readonly OldEntry[] }[];
export const ENTRIES: readonly OldEntry[];
