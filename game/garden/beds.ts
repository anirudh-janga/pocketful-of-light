import type { Spot } from './geo.ts';
import { chance } from './geo.ts';
import { dugOf } from './dig.ts';
// The flowers somebody planted: what is where, what was done last, and how it is kept. Nothing here needs a browser.

export interface Plant {
  /** Which flower, in which of its colors. */
  id: string;
  color: number;
  x: number;
  y: number;
  /** Decides how tall it is, which of its looks it has and which way it faces, so no two in a bed are alike. */
  seed: number;
}
/** Where a flower can live: in the lawn and in beds, at the water's edge, or in the water. */
export type Home = 'land' | 'edge' | 'water';
type Deed = { put: Plant[]; took: Plant[] };

const VERSION = 1;
const PLACES = 100;
const MOST_UNDO = 60;

export const looks = (p: Plant): { look: number; other: boolean; size: number } => {
  const r = chance(p.seed);
  return { look: Math.floor(r() * 2), other: r() < 0.5, size: 0.86 + r() * 0.26 };
};

/** The spots of a little group round where you tap: one in the middle, the others about it, never in a row. */
export function clump([x, y]: Spot, apart: number, many: number, seed: number): Spot[] {
  const r = chance(seed);
  const out: Spot[] = [[x, y]];
  const turn = r() * 6.283;
  for (let i = 1; i < many; i++) {
    const a = turn + i * 2.39996;
    const d = apart * 0.92 * Math.sqrt(i) * (0.86 + r() * 0.24);
    out.push([x + Math.cos(a) * d, y + Math.sin(a) * d]);
  }
  return out;
}

/** Fills round beds with flowers, as somebody did before you came. `apart` says how far apart a flower is planted, or nothing if there is no such flower. */
export function firstPlants(
  beds: readonly { at: Spot; r: number; with?: string[]; thin?: number }[],
  apart: (id: string) => number | undefined,
): Plant[] {
  const out: Plant[] = [];
  const r = chance(5);
  for (const bed of beds) {
    const all = (bed.with ?? []).filter((id) => apart(id));
    for (let i = 0; all.length && i < (40 + 60 * bed.r * bed.r) * (bed.thin ?? 1); i++) {
      const id = all[i % all.length];
      const a = r() * 6.283;
      const d = Math.sqrt(r()) * (bed.r - 0.06);
      const [x, y] = [bed.at[0] + Math.cos(a) * d, bed.at[1] + Math.sin(a) * d];
      if (out.some((p) => Math.hypot(p.x - x, p.y - y) < ((apart(p.id)! + apart(id)!) / 2) * 0.8)) continue;
      out.push({ id, color: Math.floor(r() * 3), x, y, seed: Math.floor(r() * 1e9) });
    }
  }
  return out;
}

export class Beds {
  private all: Plant[] = [];
  private readonly deeds: Deed[] = [];
  private readonly undone: Deed[] = [];
  private open: Deed | null = null;

  get plants(): readonly Plant[] {
    return this.all;
  }
  get canUndo(): boolean {
    return this.deeds.length > 0;
  }
  get canRedo(): boolean {
    return this.undone.length > 0;
  }

  /** Whatever is done until `done` is undone together. */
  begin(): void {
    this.open = { put: [], took: [] };
  }
  done(): void {
    if (this.open && (this.open.put.length || this.open.took.length)) {
      this.deeds.push(this.open);
      this.undone.length = 0;
    }
    if (this.deeds.length > MOST_UNDO) this.deeds.shift();
    this.open = null;
  }

  /** Whether there is room for a flower here. */
  room(x: number, y: number, apart: number): boolean {
    return this.all.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > (apart * 0.72) ** 2 || !!dugOf(p.id));
  }
  /** What stood here before you came. It is not yours to undo. */
  start(plants: Plant[]): void {
    this.all = plants;
  }
  put(p: Plant): void {
    this.all.push(p);
    this.open?.put.push(p);
  }
  take(p: Plant): void {
    this.all = this.all.filter((q) => q !== p);
    if (!this.open) return;
    // what came and went again in one go never was
    const fresh = this.open.put.indexOf(p);
    if (fresh < 0) this.open.took.push(p);
    else this.open.put.splice(fresh, 1);
  }
  /** The flower nearest to a spot, if one is within reach. Or the nearest patch of something that was dug. */
  nearest(x: number, y: number, reach: number, dug?: string): Plant | null {
    let best: Plant | null = null;
    let least = reach * reach;
    for (const p of this.all) {
      if (dug ? p.id !== dug : dugOf(p.id)) continue;
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < least) {
        least = d;
        best = p;
      }
    }
    return best;
  }
  /** Takes back the last thing done, and says what came and what went. */
  undo(): Deed | null {
    const d = this.deeds.pop();
    if (!d) return null;
    this.undone.push(d);
    return this.change({ put: d.took, took: d.put });
  }
  /** Does again what was taken back last. */
  redo(): Deed | null {
    const d = this.undone.pop();
    if (!d) return null;
    this.deeds.push(d);
    return this.change(d);
  }
  private change(d: Deed): Deed {
    const gone = new Set(d.took);
    this.all = [...this.all.filter((p) => !gone.has(p)), ...d.put];
    return d;
  }

  /** Short enough to keep thousands: flowers are named once, places are whole numbers. */
  write(): string {
    const names = [...new Set(this.all.map((p) => p.id))];
    return JSON.stringify({
      version: VERSION,
      names,
      plants: this.all.map((p) => [names.indexOf(p.id), p.color, Math.round(p.x * PLACES), Math.round(p.y * PLACES), p.seed]),
    });
  }
  /** Brings back what was kept, leaving out whatever cannot be read. False if there was nothing. */
  read(text: string | null): boolean {
    try {
      const kept = JSON.parse(text ?? '') as { version?: number; names?: unknown; plants?: unknown };
      if (!Number.isInteger(kept?.version) || !Array.isArray(kept.names) || !Array.isArray(kept.plants)) return false;
      const { names } = kept;
      this.all = kept.plants.flatMap((row: unknown) => {
        if (!Array.isArray(row) || row.length < 5 || !row.every(Number.isFinite)) return [];
        const [n, color, x, y, seed] = row as number[];
        return typeof names[n] === 'string' ? [{ id: names[n], color, x: x / PLACES, y: y / PLACES, seed }] : [];
      });
      return true;
    } catch {
      return false;
    }
  }
}
