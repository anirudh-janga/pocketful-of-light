import type { Picture } from './art.ts';
import { chance, clamp, mix } from './geo.ts';
import type { Spot } from './geo.ts';
import { stand } from './pictures.ts';
import type { Standing } from './pictures.ts';
// How each animal of the garden goes about its day. None of them wants anything, and all of them make way for the traveler.
export const TURN = Math.PI * 2;
export type Kind =
  | 'ducks'
  | 'rabbits'
  | 'fishes'
  | 'butterflies'
  | 'butterflies2'
  | 'bees'
  | 'bees2'
  | 'dragonflies'
  | 'hummingbirds'
  | 'songbirds'
  | 'fireflies';

/** What the animals have to know of the garden. */
export interface World {
  /** How far a spot is from the water's edge: below zero in the water. */
  water(x: number, y: number): number;
  /** Whether a rabbit can sit here. */
  lawn(x: number, y: number): boolean;
  /** A flower somewhere, if there is any. */
  flower(pick: number): Spot | null;
  ripple(x: number, y: number, strong: number): void;
}
export interface Me {
  x: number;
  y: number;
}
export type Art = (kind: Kind, row: number, way: number) => Picture;

export const near = (from: number, to: number, most: number): number => {
  const d = ((((to - from + Math.PI) % TURN) + TURN) % TURN) - Math.PI;
  return from + clamp(d, -most, most);
};
export abstract class Animal {
  x = 0;
  y = 0;
  way = 0;
  /** When it is about: bees sleep at night, and fireflies by day. */
  readonly when: 'always' | 'day' | 'night' = 'always';
  protected time: number;
  protected readonly r: () => number;
  constructor(seed: number) {
    this.r = chance(seed);
    this.time = this.r() * 20;
  }
  abstract live(dt: number, w: World, me: Me): void;
  abstract draw(art: Art): Standing[];
  protected from(me: Me): number {
    return Math.hypot(this.x - me.x, this.y - me.y);
  }
  protected on(dt: number, speed: number): void {
    this.x += Math.cos(this.way) * speed * dt;
    this.y += Math.sin(this.way) * speed * dt;
  }
}

/** Swims from one place in the pond to another, rests, and now and then tips over to look for food. Ducklings keep behind their mother. */
export class Duck extends Animal {
  private goal: Spot | null = null;
  private rest = 0;
  private dips = 0;
  private speed = 0;
  private wake = 0;
  readonly look: number;
  private readonly mother: Duck | null;
  private readonly place: number;
  constructor(seed: number, at: Spot, look: number, mother: Duck | null = null, place = 0) {
    super(seed);
    [this.x, this.y] = at;
    this.look = look;
    this.mother = mother;
    this.place = place;
    this.rest = this.r() * 6;
  }
  live(dt: number, w: World, me: Me): void {
    this.time += dt;
    this.dips = Math.max(0, this.dips - dt);
    let fast = 0;
    if (this.mother) {
      const m = this.mother;
      const back = 0.34 + this.place * 0.2;
      const side = Math.sin(this.time * 0.7 + this.place * 2) * 0.09;
      const to: Spot = [m.x - Math.cos(m.way) * back - Math.sin(m.way) * side, m.y - Math.sin(m.way) * back + Math.cos(m.way) * side];
      const far = Math.hypot(to[0] - this.x, to[1] - this.y);
      if (far > 0.1) {
        this.way = near(this.way, Math.atan2(to[1] - this.y, to[0] - this.x), dt * 3);
        fast = Math.min(0.75, far * 1.1);
      }
    } else if (this.goal) {
      const far = Math.hypot(this.goal[0] - this.x, this.goal[1] - this.y);
      this.way = near(this.way, Math.atan2(this.goal[1] - this.y, this.goal[0] - this.x), dt * 1.1);
      fast = far < 0.8 ? 0.16 : 0.34;
      if (far < 0.35) {
        this.goal = null;
        this.rest = 2 + this.r() * 7;
        if (this.r() < 0.5) this.dips = 2.2 + this.r() * 2;
      }
    } else if ((this.rest -= dt) < 0 || this.from(me) < 1.1) this.goal = this.find(w, me);
    this.speed = mix(this.speed, this.dips ? 0 : fast, 1 - Math.exp(-dt * 2));
    const [x, y] = [this.x, this.y];
    this.on(dt, this.speed);
    if (w.water(this.x, this.y) > -0.3 && w.water(this.x, this.y) > w.water(x, y)) {
      [this.x, this.y] = [x, y];
      this.goal = null;
      this.rest = 0;
    }
    if ((this.wake -= dt) < 0) {
      this.wake = this.dips ? 0.9 : 1.6;
      if (!this.mother && (this.speed > 0.1 || this.dips)) w.ripple(this.x, this.y, 0.28);
    }
  }
  /** A spot in the pond with open water all the way there. */
  private find(w: World, me: Me): Spot | null {
    for (let k = 0; k < 12; k++) {
      const a = this.r() * TURN;
      const d = 1 + this.r() * 3.5;
      const to: Spot = [this.x + Math.cos(a) * d, this.y + Math.sin(a) * d];
      const open = [0.25, 0.5, 0.75, 1].every((t) => w.water(mix(this.x, to[0], t), mix(this.y, to[1], t)) < -0.45);
      if (open && Math.hypot(to[0] - me.x, to[1] - me.y) > 1.2) return to;
    }
    return null;
  }
  draw(art: Art): Standing[] {
    const bob = Math.sin(this.time * 2.1) * 0.006 + (this.dips ? Math.sin(this.time * 7) * 0.008 : 0);
    const picture = art('ducks', this.look * 2 + (this.dips ? 1 : 0), this.way);
    return [stand({ x: this.x, y: this.y, z: bob, picture, size: this.mother ? 1.15 : 1.25 })];
  }
}

/** Glides about under the water. */
export class Fish extends Animal {
  private readonly coat: number;
  private bend = 0;
  constructor(seed: number, at: Spot, coat: number) {
    super(seed);
    [this.x, this.y] = at;
    this.way = this.r() * TURN;
    this.coat = coat;
  }
  live(dt: number, w: World, me: Me): void {
    this.time += dt;
    const shy = this.from(me) < 1.2;
    const ahead = (a: number): number => w.water(this.x + Math.cos(this.way + a) * 0.7, this.y + Math.sin(this.way + a) * 0.7);
    this.bend = Math.sin(this.time * 0.43) * 0.5 + Math.sin(this.time * 0.17) * 0.6;
    if (ahead(0) > -0.35) this.bend = ahead(0.8) < ahead(-0.8) ? 2.6 : -2.6;
    this.way += this.bend * dt;
    const [x, y] = [this.x, this.y];
    this.on(dt, (shy ? 0.7 : 0.17) + 0.07 * Math.sin(this.time * 0.9));
    if (w.water(this.x, this.y) > -0.25 && w.water(this.x, this.y) > w.water(x, y)) [this.x, this.y] = [x, y];
  }
  draw(art: Art): Standing[] {
    const beat = Math.round(Math.sin(this.time * 5)) + 1;
    return [stand({ x: this.x, y: this.y, picture: art('fishes', this.coat * 3 + beat, this.way), size: 1.25, solid: 0.6, flat: true })];
  }
}

/** Sits in the grass, nibbles, hops on a little, and runs when you come too near. */
export class Rabbit extends Animal {
  private hop = 0;
  private wait = 2;
  private many = 0;
  private z = 0;
  private readonly coat: number;
  private readonly large: number;
  constructor(seed: number, at: Spot, coat: number, large = 1) {
    super(seed);
    [this.x, this.y] = at;
    this.way = this.r() * TURN;
    this.coat = coat;
    this.large = large;
  }
  live(dt: number, w: World, me: Me): void {
    this.time += dt;
    const shy = this.from(me) < 1.7;
    if (this.hop > 0) {
      this.hop = Math.max(0, this.hop - dt / 0.34);
      this.on(dt, shy ? 2 : 1.15);
      this.z = Math.sin(this.hop * Math.PI) * 0.15;
      return;
    }
    this.z = 0;
    if (!w.lawn(this.x, this.y) && this.flee(w)) return;
    this.wait -= dt * (shy ? 12 : 1);
    if (this.wait > 0) return;
    if (shy) this.way = Math.atan2(this.y - me.y, this.x - me.x) + (this.r() - 0.5) * 0.9;
    else if (!this.many) {
      this.way += (this.r() - 0.5) * 2.4;
      this.many = 1 + Math.floor(this.r() * 4);
    }
    for (let k = 0; k < 9 && !this.free(w); k++) this.way += 0.7;
    if (!this.free(w)) {
      this.wait = 1;
      return;
    }
    this.hop = 1;
    this.many = Math.max(0, this.many - 1);
    this.wait = this.many ? 0.12 : 2 + this.r() * 8;
  }
  /** Something was dug or set up where it sits: off to the nearest grass, hop after hop. */
  private flee(w: World): boolean {
    for (let far = 0.25; far < 6; far += 0.25) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * TURN;
        if (!w.lawn(this.x + Math.cos(a) * far, this.y + Math.sin(a) * far)) continue;
        this.way = a;
        this.hop = 1;
        this.wait = 0.1;
        return true;
      }
    }
    return false;
  }
  private free(w: World): boolean {
    return [0.15, 0.3, 0.45, 0.6, 0.75].every((d) => w.lawn(this.x + Math.cos(this.way) * d, this.y + Math.sin(this.way) * d));
  }
  draw(art: Art): Standing[] {
    const pose = this.hop > 0.72 || (this.hop > 0 && this.hop < 0.25) ? 1 : this.hop ? 2 : 0;
    // nibbling
    const size = 1.3 + (this.hop ? 0 : Math.max(0, Math.sin(this.time * 9)) * 0.012 * (Math.sin(this.time * 0.8) > 0.2 ? 1 : 0));
    return [stand({ x: this.x, y: this.y, z: this.z, picture: art('rabbits', this.coat * 3 + pose, this.way), size: size * this.large })];
  }
}
