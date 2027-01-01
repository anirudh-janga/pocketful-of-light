import type { Placement, Thing } from '../core/thing.ts';
import { apply } from '../lib/matrix.ts';
import { smokeCards } from '../style/index.ts';
// The smoke over the homes. All of it is drawn at once, wherever it is.
const KINDLED = 6; // seconds until a fire burns well, or is out

export type Hearth = Pick<Placement, 'at' | 'seed' | 'index'> & { thing: Thing };

export class Smoke {
  readonly mesh;
  private readonly homes: readonly Hearth[];
  private readonly cards;
  private burns: number[] | null = null;

  constructor(all: Iterable<Hearth>) {
    this.homes = [...all].filter((h) => h.thing.hearth);
    this.cards = smokeCards(this.homes.map(({ at, seed, thing }, k) => ({ at: apply(at, thing.hearth!.at(seed)), own: (k * 0.381966) % 1 })));
    this.mesh = this.cards.mesh;
  }

  update(hour: number, season: number, dt: number): void {
    const want = this.homes.map(({ thing, index }) => thing.hearth!.burns(index, hour, season));
    const step = dt / KINDLED;
    const { burns } = this;
    this.burns = burns && dt ? burns.map((v, k) => v + Math.max(-step, Math.min(step, want[k] - v))) : want;
    this.cards.burn(this.burns);
  }

  forget(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}
