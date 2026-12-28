import type { Thing } from './thing.ts';
// Every thing that has been made, and the gate that says how far each may go.

/** drawing: only in the catalogue. world: also in the open world. */
export type Standing = 'drawing' | 'world';

export class Registry {
  private readonly things = new Map<string, Thing>();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each thing knows the type of its own state
  add(...things: Thing<any>[]): this {
    for (const t of things) {
      if (this.things.has(t.id)) throw new Error(`two things are called ${t.id}`);
      this.things.set(t.id, t as Thing);
    }
    return this;
  }
  get(id: string): Thing {
    const t = this.things.get(id);
    if (!t) throw new Error(`there is no thing called ${id}`);
    return t;
  }
  all(): Thing[] {
    return [...this.things.values()];
  }
}

/** Who is let in to the open world. The list is in world/admitted.ts. */
export class Gate {
  private readonly open: Map<string, Standing>;
  constructor(list: Readonly<Record<string, Standing>>) {
    this.open = new Map(Object.entries(list));
  }
  admits(id: string): boolean {
    return this.open.get(id) === 'world';
  }
  set(id: string, standing: Standing): void {
    this.open.set(id, standing);
  }
}
