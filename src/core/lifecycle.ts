import type { Wish } from './thing.ts';
import type { Site } from '../world/site.ts';
import type { World } from '../world/world.ts';
import type { Being } from '../world/world.ts';
// The moments in the life of the world. A thing asks to be told about the ones it
// cares for, and nothing else in the game needs to know that it exists.

/** Building the world, in this order. Each step can use all that came before. */
export const BUILDING = ['terrain', 'water', 'railway', 'town', 'plants', 'animals'] as const;
export type Phase = (typeof BUILDING)[number];

/** While you are in it. */
export interface Living {
  /** everything is in its place */
  ready: { world: World };
  /** something came near enough to need a life of its own, or went away again */
  wake: { world: World; being: Being };
  sleep: { world: World; being: Being };
  /** once every frame, after all have moved */
  step: { world: World; dt: number };
  /** the hour passed a whole number: lamps, doors, bells */
  hour: { world: World; hour: number };
  /** the world did what a thing, or a key, asked of it */
  granted: { world: World; wish: Wish };
  /** you did something with it from close by */
  used: { world: World; being: Being };
  /** a thing was let in or taken out while you watched */
  admitted: { world: World; id: string };
  removed: { world: World; id: string };
}
export type Moments = Record<Phase, Site> & Living;
export type Moment = keyof Moments;
export type Hooks = { [M in Moment]?: (told: Moments[M]) => void };

export class Lifecycle {
  private readonly told = new Map<Moment, Map<string, (told: never) => void>>();

  /** `who` is the thing or part of the game that wants to know. */
  register(who: string, hooks: Hooks): void {
    for (const [moment, hook] of Object.entries(hooks) as [Moment, (told: never) => void][]) {
      let list = this.told.get(moment);
      if (!list) this.told.set(moment, (list = new Map()));
      if (list.has(who)) throw new Error(`${who} is already told about ${moment}`);
      list.set(who, hook);
    }
  }

  forget(who: string): void {
    for (const list of this.told.values()) list.delete(who);
  }

  tell<M extends Moment>(moment: M, what: Moments[M], only?: string): void {
    const list = this.told.get(moment);
    if (!list) return;
    for (const [who, hook] of [...list]) {
      if (only === undefined || who === only) (hook as (told: Moments[M]) => void)(what);
    }
  }

  /** Who is told about a moment, in order. */
  listeners(moment: Moment): string[] {
    return [...(this.told.get(moment)?.keys() ?? [])];
  }
}
