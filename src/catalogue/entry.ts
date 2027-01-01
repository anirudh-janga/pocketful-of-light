import type { Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { Pose, Thing } from '../core/thing.ts';
import type { Mat4 } from '../lib/matrix.ts';
// One line in the catalogue: anything at all that can be looked at by itself.
export type Act = readonly [id: string, name: string];
export type Numbers = readonly [x: number, y: number, z: number];

/** What the camera and the light of the stage are doing, for things that care. */
export interface Seen { cam: PerspectiveCamera; high: number; dt: number; t: number; hour: number; season: number; scene: Scene; renderer: WebGLRenderer }

export interface Made {
  object: Object3D;
  update?(t: number, dt: number): void;
  /** asks for one of the things it can do; it may need more room for it */
  act?(id: string): Partial<Made> | void;
  /** last thing before it is drawn */
  view?(seen: Seen): void;
  /** the hour, the season and the ice, if it sets them itself */
  light?(t: number): { hour?: number; season?: number; ice?: number };
  /** moves the camera by itself, or null to leave it to you */
  drive?(t: number): { at: Numbers; to: Numbers } | null;
  /** the camera stays above this */
  floor?(x: number, z: number): number;
  /** how much detail to draw, 1 to 4, or null to go by how large it looks */
  detail?(level: number | null): void;
  /** puts it on another ground, for things that walk: one of GROUNDS */
  stand?(ground: string): void;
  /** where it really is, and what is under it, though the stage holds it in the middle */
  being?(): { thing: Thing; at: Mat4; pose: Pose | null; height(x: number, z: number): number };
  /** when every shape it needs has been made */
  ready?(): Promise<void>;
  forget?(): void;
  acts?: readonly Act[];
  /** the space it takes up in units, when that cannot be measured */
  size?: Numbers;
  middle?: Numbers;
  /** the size to tell people, in metres: long, wide, high */
  told?: Numbers;
  /** where to look from and which way, for things you stand inside */
  eye?: Numbers;
  look?: readonly [turn: number, pitch: number];
  /** true if what it is made of is used again, so it is not thrown away */
  keep?: boolean;
}

export interface Entry {
  id: string;
  name: string;
  group: string;
  shelf?: string;
  /** how far it has come, for anything that is to stand in the world */
  stands?: 'world' | 'drawing' | 'sketch';
  looks?: readonly string[];
  acts?: readonly Act[];
  /** the hour it is best seen at */
  hour?: number;
  /** false for things that fly or float, which throw no shadow under them */
  ground?: boolean;
  /** the side to look from first */
  from?: readonly [turn: number, high: number];
  /** begin in the middle of it, looking out */
  inside?: boolean;
  /** draws clouds and lets their shadows pass */
  sky?: boolean;
  /** said under its name: what to look for */
  about?: string;
  make(look: number): Made;
}
