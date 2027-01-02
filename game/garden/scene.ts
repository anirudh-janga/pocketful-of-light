import type { Bloom, Flowers, Picture } from './art.ts';
import { looks } from './beds.ts';
import type { Plant } from './beds.ts';
import { builtOf } from './built.ts';
import type { Built } from './built.ts';
import { dugOf } from './dig.ts';
import { stand } from './pictures.ts';
import type { Lamp, Standing } from './pictures.ts';
import { clamp, ease, farOf, mix } from './geo.ts';
import type { Place } from './place.ts';
// Everything that stands in a garden, in the order it is drawn: what lies flat first, then from the farthest to the nearest.

const GROWS = 3.2; // seconds from a shoot to a flower
const SHOOT = 0.3; // how large a shoot is
const OPENS = 0.55; // how far along it is when the bud opens

interface Growing {
  /** What was set up, as it stands. */
  built?: { art: Bloom; all: Standing[] };
  plant: Plant;
  age: number;
  wait: number;
  apart: ReturnType<typeof looks>;
}
const byFar = (a: Standing, b: Standing): number => b.far - a.far;

export class Scene {
  private readonly flat: Standing[] = [];
  private readonly things: Standing[] = [];
  private readonly tall: Standing[] = [];
  private readonly plants = new Map<Plant, Growing>();
  private grown: Standing[] = [];
  /** What was set up and is high enough to hide somebody. */
  private roofs: Standing[] = [];
  /** Plants that still change, and so are made again for each picture. */
  private readonly young = new Set<Growing>();
  private fixed: Standing[] = [];
  private stale = true;
  /** Where nothing of the lawn is left: long grass there is not drawn. */
  bare: (x: number, y: number) => boolean = () => false;
  private readonly feet = new Map<Standing, readonly [x: number, y: number]>();
  readonly lamps: Lamp[] = [];

  private readonly flowers: Flowers;

  constructor(place: Place, pictures: ReadonlyMap<string, Picture>, flowers: Flowers) {
    this.flowers = flowers;
    for (const t of place.things) {
      const picture = pictures.get(t.is);
      const kind = place.kinds[t.is];
      if (!picture || !kind) throw new Error(`There is no picture of ${t.is}`);
      const s = stand({ x: t.at[0], y: t.at[1], picture, size: t.size ?? 1, other: t.other, flat: kind.flat, bends: kind.bends, solid: 1 });
      if (kind.mid) s.far = farOf(t.at[0] + kind.mid[0], t.at[1] + kind.mid[1]);
      (kind.flat ? this.flat : this.things).push(s);
      if (kind.bends) this.feet.set(s, t.at);
      if (kind.tall) this.tall.push(s);
      if (kind.lamp) this.lamps.push({ x: t.at[0] + kind.lamp[0], y: t.at[1] + kind.lamp[1], far: kind.lamp[3], strong: kind.lamp[4] });
    }
  }

  /** Somebody planted this. It stays a shoot until it is tended, or for so many seconds. Without a wait it is there in full bloom. */
  add(plant: Plant, wait = -1): void {
    if (dugOf(plant.id)) return;
    const g: Growing = { plant, age: wait < 0 ? GROWS : 0, wait, apart: looks(plant) };
    this.plants.set(plant, g);
    const l = builtOf(plant.id)?.lamp;
    if (l) this.lamps.push({ x: plant.x + l[0], y: plant.y + l[1], far: l[2], strong: l[3], of: plant });
    if (wait >= 0) this.young.add(g);
    this.stale = true;
  }
  remove(plant: Plant): void {
    const g = this.plants.get(plant);
    if (!g) return;
    this.plants.delete(plant);
    const lit = this.lamps.findIndex((l) => l.of === plant);
    if (lit >= 0) this.lamps.splice(lit, 1);
    this.young.delete(g);
    this.stale = true;
  }
  /** These start to grow now, one after the other. */
  tend(plants: readonly Plant[]): void {
    plants.forEach((p, k) => {
      const g = this.plants.get(p);
      if (g) g.wait = Math.min(g.wait, k * 0.12);
    });
  }
  /** Flowers whose pictures are not here, if they are near enough to a spot. */
  missing(near: (p: Plant) => boolean): Plant[] {
    const out = new Map<string, Plant>();
    for (const p of this.plants.keys()) {
      const key = `${p.id} ${p.color}`;
      if (!out.has(key) && !this.flowers.get(p.id, p.color) && near(p)) out.set(key, p);
    }
    return [...out.values()];
  }
  /** Pictures of flowers came in, or had to go. */
  refresh(): void {
    this.stale = true;
  }

  live(dt: number, me: Standing | null): void {
    for (const g of this.young) {
      if ((g.wait -= dt) > 0) continue;
      g.age += dt;
      if (g.age >= GROWS) {
        this.young.delete(g);
        this.stale = true;
      }
    }
    for (const t of [...this.tall, ...this.roofs]) {
      const goal = me && t.far < me.far - 0.1 && this.hides(t, me) ? 0.34 : 1;
      t.solid = clamp(mix(t.solid!, goal, 1 - Math.exp(-dt * 7)), 0, 1);
    }
  }
  /** Whether a thing covers somebody who stands behind it. */
  private hides(t: Standing, me: Standing): boolean {
    const { cell, x, y, ppu } = t.picture;
    const k = t.size / ppu;
    const left = t.u - (t.other ? cell.w - x : x) * k;
    const top = t.v + y * k;
    const v = me.v + 0.4;
    return me.u > left + 0.15 && me.u < left + cell.w * k - 0.15 && v < top - 0.1 && v > top - cell.h * k;
  }

  private drawn(g: Growing): Standing[] {
    const { plant, apart } = g;
    const art = this.flowers.get(plant.id, plant.color);
    if (!art) return [];
    const b = builtOf(plant.id);
    if (b) return this.setUp(g, b, art);
    const at = { x: plant.x, y: plant.y, other: apart.other, bends: true };
    const open = art.open[apart.look % art.open.length];
    const t = clamp(g.age / GROWS, 0, 1);
    if (t === 1) return [stand({ ...at, picture: open, size: apart.size })];
    const bloom = clamp((t - OPENS) / 0.22, 0, 1);
    const size =
      apart.size * mix(SHOOT, 1, ease(clamp(t / 0.8, 0, 1))) * (1 + 0.06 * Math.sin(clamp((t - OPENS) / (1 - OPENS), 0, 1) * Math.PI));
    const bud = stand({ ...at, picture: art.bud[apart.look % art.bud.length], size, solid: clamp(2 - bloom * 2, 0, 1) });
    return bloom ? [bud, stand({ ...at, picture: open, size, solid: clamp(bloom * 2, 0, 1) })] : [bud];
  }

  /** What was set up keeps its pictures, so that they can fade while somebody is behind them. */
  private setUp(g: Growing, b: Built, art: Bloom): Standing[] {
    if (g.built?.art === art) return g.built.all;
    const { x, y, seed } = g.plant;
    const front = stand({ x, y, picture: art.open[seed % art.open.length], size: 1, solid: 1, spans: !!b.deck });
    g.built = { art, all: [front] };
    const back = b.behind && this.flowers.get(b.behind, b.deck ? g.plant.color : 0);
    const half = b.deck ? b.deck[1] : 1.25;
    // what you stand in is drawn in two parts: one behind you, and one before you
    if (back)
      g.built.all = [
        { ...front, far: front.far + half, picture: back.open[0] },
        { ...front, far: front.far - half },
      ];
    return g.built.all;
  }

  /** All of it in order, with whoever is about. */
  list(movers: readonly Standing[]): Standing[] {
    if (this.stale) {
      this.stale = false;
      this.grown = [...this.plants.values()].filter((g) => !this.young.has(g)).flatMap((g) => this.drawn(g));
      this.roofs = [...this.plants.values()].flatMap((g) =>
        (g.built?.all ?? []).filter((t) => !t.spans && t.picture.cell.h / t.picture.ppu > 1.9).slice(-1),
      );
      const standing = this.things.filter((t) => {
        const at = this.feet.get(t);
        return !at || !this.bare(...at);
      });
      this.fixed = [...standing, ...this.grown].sort(byFar);
    }
    const moving = [...movers.filter((s) => !s.flat), ...[...this.young].flatMap((g) => this.drawn(g))].sort(byFar);
    const out = [...movers.filter((s) => s.flat), ...this.flat];
    let k = 0;
    for (const s of this.fixed) {
      while (k < moving.length && moving[k].far > s.far) out.push(moving[k++]);
      out.push(s);
    }
    return [...out, ...moving.slice(k)];
  }
}
