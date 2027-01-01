import { Beds, clump } from './beds.ts';
import type { Home, Plant } from './beds.ts';
import type { Flower } from './flowers.ts';
import type { Spot } from './geo.ts';
import type { Way } from './tray.ts';
// What a finger does while you plant: flowers come up exactly where you touch, and a drag leaves a drift of them behind it.
const CLUMP = 6;
const REACH = 0.34;
const MOST = 6000;

export interface Ground {
  /** What grows at a spot: in the lawn, at the water's edge, in the water, or null where nothing can be planted. */
  home(x: number, y: number): Home | null;
}
export interface Choice {
  flower: Flower;
  color: number;
  way: Way;
}
export interface Change {
  put: Plant[];
  took: Plant[];
  /** Why nothing could be planted. */ why?: string;
}

const LIVES: Record<Home, readonly Home[]> = { land: ['land', 'edge'], edge: ['edge', 'land'], water: ['water'] };

export class Planting {
  private last: Spot | null = null;
  /** The flower in your hand, while you move it. */
  private held: Plant | null = null;
  private seed = Math.floor(Math.random() * 1e9);
  readonly beds: Beds;
  private readonly ground: Ground;

  constructor(beds: Beds, ground: Ground) {
    this.beds = beds;
    this.ground = ground;
  }

  begin(): void {
    this.beds.begin();
    this.last = null;
    this.held = null;
  }
  done(): void {
    this.beds.done();
    this.last = null;
  }

  /** A touch, or the next spot of a drag. */
  touch(at: Spot, { flower, color, way }: Choice, dragging: boolean): Change {
    if (way === 'take') {
      const took: Plant[] = [];
      for (let p; (p = this.beds.nearest(...at, REACH)) && took.length < (dragging ? 40 : 1);) {
        this.beds.take(p);
        took.push(p);
      }
      return { put: [], took };
    }
    if (way === 'move') return this.move(at);
    const apart = flower.apart;
    const step = way === 'clump' ? apart * 1.5 : apart;
    if (this.last && Math.hypot(at[0] - this.last[0], at[1] - this.last[1]) < step) return { put: [], took: [] };
    this.last = at;
    const here = this.ground.home(...at);
    if (!here || !LIVES[flower.home].includes(here)) {
      const why =
        flower.home === 'water'
          ? `${flower.name} grows in the pond.`
          : here === 'water'
            ? `${flower.name} would rather have dry feet.`
            : 'Nothing takes root here.';
      return { put: [], took: [], why: dragging ? undefined : why };
    }
    if (this.beds.plants.length >= MOST) return { put: [], took: [], why: 'The garden is full to the last corner.' };
    const many = way === 'one' ? 1 : dragging ? 3 : CLUMP;
    const spots = clump(at, apart, many, this.seed++);
    const put: Plant[] = [];
    for (const [x, y] of spots) {
      const home = this.ground.home(x, y);
      if (!home || !LIVES[flower.home].includes(home) || !this.beds.room(x, y, apart)) continue;
      const seed = this.seed++;
      const p: Plant = {
        id: flower.id,
        color: color < 0 ? seed % flower.colors.length : color,
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100,
        seed,
      };
      this.beds.put(p);
      put.push(p);
    }
    return { put, took: [], why: put.length || dragging ? undefined : 'There is no room left just here.' };
  }

  /** Takes up the flower that is touched, and carries it along wherever it can grow. */
  private move(at: Spot): Change {
    const p = this.held ?? this.beds.nearest(...at, REACH);
    if (!p) return { put: [], took: [], why: this.last ? undefined : 'Touch a flower, and pull it to its new place.' };
    const first = !this.held;
    this.held = p;
    this.last = at;
    const home = this.ground.home(...at);
    // it can go wherever it stands now, and wherever its kind is at home
    const now = this.ground.home(p.x, p.y);
    if (first || !home || (now === 'water') !== (home === 'water')) return { put: [], took: [] };
    const moved = { ...p, x: Math.round(at[0] * 100) / 100, y: Math.round(at[1] * 100) / 100 };
    this.beds.take(p);
    this.beds.put(moved);
    this.held = moved;
    return { put: [moved], took: [p] };
  }
}
