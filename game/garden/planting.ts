import { Beds, clump } from './beds.ts';
import type { Home, Plant } from './beds.ts';
import { builtOf, reach, wayOf } from './built.ts';
import type { Built } from './built.ts';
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

const FULL: Change = { put: [], took: [], why: 'The garden is full to the last corner.' };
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
    if (flower.built) return this.setUp(at, flower.built, Math.max(0, color), dragging);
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
    if (this.beds.plants.length >= MOST) return FULL;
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

  /** Sets something up. What comes in lengths is laid along the stroke, each length turned the way the finger went. */
  private setUp(at: Spot, b: Built, turned: number, dragging: boolean): Change {
    if (this.beds.plants.length >= MOST) return FULL;
    if (b.long && dragging) {
      if (!this.last) this.last = at;
      const put: Plant[] = [];
      for (let n = 0; n < 60; n++) {
        const [x, y]: Spot = this.last;
        const turned = Math.atan2(at[1] - y, at[0] - x);
        if (Math.hypot(at[0] - x, at[1] - y) < b.long - 0.01) break;
        const along = (k: number): Spot => [x + Math.cos(turned) * b.long! * k, y + Math.sin(turned) * b.long! * k];
        const p = this.stand(along(0.5), b, wayOf(b, turned));
        if (p) put.push(p);
        this.last = along(1);
      }
      return { put, took: [] };
    }
    if (dragging && this.last) return { put: [], took: [] };
    this.last = at;
    const p = this.stand(at, b, turned);
    return p ? { put: [p], took: [] } : { put: [], took: [], why: 'There is no room for it just here.' };
  }
  private stand(at: Spot, b: Built, color: number): Plant | null {
    const near = (p: Plant): boolean => {
      const other = builtOf(p.id);
      const room = other && (b.long && other.long ? Math.min(b.long, other.long) * 0.55 : (reach(b) + reach(other)) * 0.8);
      return !!room && Math.hypot(p.x - at[0], p.y - at[1]) < room;
    };
    if (this.ground.home(...at) === 'water' || !this.ground.home(...at) || this.beds.plants.some(near)) return null;
    const p: Plant = { id: b.id, color, x: Math.round(at[0] * 100) / 100, y: Math.round(at[1] * 100) / 100, seed: this.seed++ };
    this.beds.put(p);
    return p;
  }
  /** Turns what was set up last a little further, or says null when it is gone. */
  turn(p: Plant, ways: number): Change | null {
    if (!this.beds.plants.includes(p)) return null;
    const next = { ...p, color: (p.color + 1) % ways };
    this.beds.begin();
    this.beds.take(p);
    this.beds.put(next);
    this.beds.done();
    return { put: [next], took: [p] };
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
