import { Beds, clump } from './beds.ts';
import type { Home, Plant } from './beds.ts';
import { angleOf, builtOf, reach, wayOf } from './built.ts';
import type { Built } from './built.ts';
import { apartOf, dugOf, sizeOf } from './dig.ts';
import type { Dug } from './dig.ts';
import { flowerOf } from './flowers.ts';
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
  /** Whether somebody can stand here with dry feet, on a path as well as on the lawn. */
  dry?(x: number, y: number): boolean;
  /** Why a patch of this size cannot be dug here, or null if it can. */
  bar?(d: Dug, x: number, y: number, r: number): string | null;
  /** These patches came or went, so the ground is another now. */
  dig?(changed: readonly Plant[]): void;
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
  /** The finger leaves the ground, and what comes next belongs to the same work. */
  lift(): void {
    this.last = null;
  }
  done(): void {
    this.beds.done();
    this.last = null;
  }

  /** A touch, or the next spot of a drag. */
  touch(at: Spot, { flower, color, way }: Choice, dragging: boolean): Change {
    if (flower.dug) return way === 'take' ? this.fill(at, flower.dug) : this.dig(at, flower.dug, Math.max(0, color), dragging);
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
    const step = way === 'clump' && !flower.mix ? apart * 1.5 : apart;
    if (this.last && Math.hypot(at[0] - this.last[0], at[1] - this.last[1]) < step) return { put: [], took: [] };
    this.last = at;
    const here = this.ground.home(...at);
    const lives = (f: Flower): boolean => !!here && LIVES[f.home].includes(here);
    if (!here || !(flower.mix?.some((k) => lives(k.flower)) ?? lives(flower))) {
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
    // of a mixture, two kinds at a time stand together, the taller one in the middle
    const kinds = flower.mix?.filter((k) => LIVES[k.flower.home].includes(here)) ?? [{ flower, color }];
    const pair =
      kinds.length > 1 ? [this.seed % kinds.length, (this.seed * 7 + 1) % kinds.length].map((k) => kinds[k]) : [kinds[0], kinds[0]];
    pair.sort((a, b) => b.flower.height[1] - a.flower.height[1]);
    const put: Plant[] = [];
    for (const [k, [x, y]] of spots.entries()) {
      const { flower: f, color: c } = pair[k * 2 < many ? 0 : 1];
      const home = this.ground.home(x, y);
      if (!home || !LIVES[f.home].includes(home) || !this.beds.room(x, y, f.apart)) continue;
      const seed = this.seed++;
      const p: Plant = {
        id: f.id,
        color: c < 0 ? seed % f.colors.length : c,
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100,
        seed,
      };
      this.beds.put(p);
      put.push(p);
    }
    return { put, took: [], why: put.length || dragging ? undefined : 'There is no room left just here.' };
  }

  /** Digs along the stroke. Flowers that cannot live in what is there now are taken up. */
  private dig(at: Spot, d: Dug, size: number, dragging: boolean): Change {
    const r = d.sizes[size];
    const step = apartOf(r);
    const put: Plant[] = [];
    let why: string | undefined;
    for (let n = 0; n < 60; n++) {
      const left = this.last ? Math.hypot(at[0] - this.last[0], at[1] - this.last[1]) : 0;
      if (this.last && left < step) break;
      const k = step / left;
      const to: Spot = this.last ? [this.last[0] + (at[0] - this.last[0]) * k, this.last[1] + (at[1] - this.last[1]) * k] : at;
      this.last = to;
      why = this.ground.bar?.(d, ...to, r) ?? undefined;
      if (this.beds.plants.length >= MOST) return { ...FULL, put };
      if (why) continue;
      const p: Plant = { id: d.id, color: size, x: Math.round(to[0] * 100) / 100, y: Math.round(to[1] * 100) / 100, seed: this.seed++ };
      this.beds.put(p);
      put.push(p);
    }
    return { put, took: this.uproot(put), why: put.length || dragging ? undefined : why };
  }
  /** Fills in what was dug here. */
  private fill(at: Spot, d: Dug): Change {
    const p = this.beds.nearest(...at, Math.max(...d.sizes), d.id);
    if (!p || Math.hypot(p.x - at[0], p.y - at[1]) > sizeOf(d, p))
      return { put: [], took: [], why: this.last ? undefined : `Touch a ${d.id} that you made.` };
    this.last = at;
    this.beds.take(p);
    return { put: [], took: [p, ...this.uproot([p])] };
  }
  /** Lays the ground anew, and takes up whatever cannot live there any more. */
  private uproot(changed: readonly Plant[]): Plant[] {
    if (!changed.length) return [];
    this.ground.dig?.(changed);
    const took = this.beds.plants.filter((q) => {
      if (dugOf(q.id) || !changed.some((p) => Math.hypot(p.x - q.x, p.y - q.y) < sizeOf(dugOf(p.id)!, p) + 1)) return false;
      const home = this.ground.home(q.x, q.y);
      const b = builtOf(q.id);
      return b?.wet ? home === 'land' : b ? !b.deck && home === 'water' : !home || !LIVES[flowerOf(q.id)?.home ?? 'land'].includes(home);
    });
    for (const q of took) this.beds.take(q);
    return took;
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
    const p = b.deck ? this.cross(at, b, turned) : this.stand(at, b, turned);
    const why = b.deck
      ? 'The water is too wide for it here. Try where it is narrow.'
      : b.wet && this.ground.home(...at) === 'land'
        ? `${b.name} grow in the water, or right beside it.`
        : 'There is no room for it just here.';
    return p ? { put: [p], took: [] } : { put: [], took: [], why };
  }
  private stand(at: Spot, b: Built, color: number): Plant | null {
    const near = (p: Plant): boolean => {
      const other = builtOf(p.id);
      if (other && !!other.low !== !!b.low) return Math.hypot(p.x - at[0], p.y - at[1]) < 0.2;
      const room = other && (b.long && other.long ? Math.min(b.long, other.long) * 0.55 : (reach(b) + reach(other)) * 0.8);
      return !!room && Math.hypot(p.x - at[0], p.y - at[1]) < room;
    };
    const here = this.ground.home(...at);
    if (b.deck ? !this.spans(at, b, color) : b.wet ? here !== 'water' && here !== 'edge' : !here || here === 'water') return null;
    if (this.beds.plants.some(near)) return null;
    const p: Plant = { id: b.id, color, x: Math.round(at[0] * 100) / 100, y: Math.round(at[1] * 100) / 100, seed: this.seed++ };
    this.beds.put(p);
    return p;
  }
  /** Whether a bridge would have both its ends on dry ground. */
  private spans([x, y]: Spot, b: Built, way: number): boolean {
    const a = angleOf(b, way);
    const dry = this.ground.dry ?? ((u, v) => ![null, 'water'].includes(this.ground.home(u, v)));
    return [-1, 1].every((k) => dry(x + Math.cos(a) * b.deck![0] * k, y + Math.sin(a) * b.deck![0] * k));
  }
  /** A bridge finds its own way over the water: turned as you chose if that fits, or else the nearest way that does. */
  private cross(at: Spot, b: Built, turned: number): Plant | null {
    for (const slide of [0, 0.3, -0.3, 0.6, -0.6]) {
      for (let k = 0; k < b.ways; k++) {
        const way = (turned + k) % b.ways;
        const a = angleOf(b, way);
        const p = this.stand([at[0] + Math.cos(a) * slide, at[1] + Math.sin(a) * slide], b, way);
        if (p) return p;
      }
    }
    return null;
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
