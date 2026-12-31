import { apply, dot, minus } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { iceOn } from '../world/weather.ts';
import type { Being, World } from '../world/world.ts';
// What is close enough to do something with, and what a tap lands on. Numbers only: it
// knows nothing of the screen, the mouse or fingers.

/** What there is to do here, and the point in the world where its label goes. */
export interface Offer { text: string; act: () => void; at: V3 }
/** Where you look from, and which way (one unit long). */
export interface Sight { from: V3; way: V3 }
/** A fixed spot you can use, for what is not a thing with a life of its own. */
export interface Spot {
  at: V3;
  /** how large it is to tap, and how near you have to be */
  round: number;
  near: number;
  /** how far over it the label stands */
  over?: number;
  text(): string | null;
  act(): void;
}
interface Found { at: V3; over?: number; round: number; near: number; text: string; act: () => void; call?: () => void }

const AHEAD = 0.72; // it is offered while it is within about 44 degrees of where you look
const BY = 0.73; // what you all but touch is offered too, but gives way to what you look at more closely
const EASY = 0.12; // a tap may miss by this much, and still counts
const CALL = 14; // units: a tap on an animal nearer than this calls it over

export class Reach {
  private readonly world: World;
  private readonly spots = new Set<Spot>();

  constructor(world: World) {
    this.world = world;
  }

  /** Lets you use a fixed spot. Call what it gives back to take the spot away again. */
  add(spot: Spot): () => void {
    this.spots.add(spot);
    return () => void this.spots.delete(spot);
  }

  /** What you are looking at, if it is near enough: what E and the button do. */
  offer(sight: Sight): Offer | null {
    let best: Offer | null = null;
    let most = AHEAD;
    for (const f of this.found(0)) {
      const to = minus(f.at, sight.from);
      const far = Math.hypot(...to) || 1;
      const ahead = Math.max(dot(to, sight.way) / far, far < f.round ? BY : 0);
      if (ahead > most) [best, most] = [{ text: f.text, act: f.act, at: [f.at[0], f.at[1] + (f.over ?? 0), f.at[2]] }, ahead];
    }
    return best;
  }

  /** Uses the nearest thing that the line of sight passes through, or calls it. Says whether there was one. */
  tap(sight: Sight): boolean {
    let hit: Found | null = null;
    let first = Infinity;
    for (const f of this.found(CALL)) {
      const to = minus(f.at, sight.from);
      const along = dot(to, sight.way);
      const aside = Math.sqrt(Math.max(0, dot(to, to) - along * along));
      if (along > 0 && along < first && aside < f.round + EASY + along * 0.02) [hit, first] = [f, along];
    }
    if (!hit) return false;
    const { you } = this.world.state;
    if (Math.hypot(hit.at[0] - you.x, hit.at[2] - you.z) <= hit.near) hit.act();
    else hit.call?.();
    return true;
  }

  /** Everything within its own reach of you, or that can be called from within `call`. */
  private* found(call: number): Generator<Found> {
    const { world } = this;
    const { you } = world.state;
    const gap = (at: V3): number => Math.hypot(at[0] - you.x, at[2] - you.z);
    for (const s of this.spots) {
      const text = s.text();
      if (text !== null && gap(s.at) <= s.near) yield { ...s, text, act: () => s.act() };
    }
    const { season, day, hour } = world.state;
    const year = { season, ice: iceOn(season, day + hour / 24) };
    for (const b of world.beings) {
      const { use } = b.thing;
      if (!use || !b.awake) continue;
      const aside = Math.hypot(use.middle[0], use.middle[2]); // a bell rope is far from the middle of its chapel
      if (Math.hypot(b.at[12] - you.x, b.at[14] - you.z) > Math.max(call, use.near) + aside + 1) continue;
      const at = apply(b.at, use.middle);
      const near = gap(at) <= use.near;
      if ((!near && !(use.call && gap(at) <= call)) || (use.front && !this.faces(b))) continue;
      if ((b.thing.about?.(b.placement.look, year) ?? 1) < 0.5) continue;
      const text = use.text(b.state);
      if (text !== null) {
        yield { at, over: use.over, round: use.round, near: use.near, text, act: () => world.use(b), call: () => world.use(b, 'far') };
      }
    }
  }
  private faces({ at }: Being): boolean {
    const { you } = this.world.state;
    return at[8] * (you.x - at[12]) + at[10] * (you.z - at[14]) > 0.2;
  }
}
