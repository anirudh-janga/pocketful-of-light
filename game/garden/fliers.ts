import type { Picture } from './art.ts';
import { Animal, TURN, near } from './animals.ts';
import type { Art, Me, World } from './animals.ts';
import { clamp, mix } from './geo.ts';
import type { Spot } from './geo.ts';
import { stand } from './pictures.ts';
import type { Standing } from './pictures.ts';
// Everything that flies in the garden: bees and butterflies at the flowers, hummingbirds, dragonflies over the pond, songbirds on the lawn,
// and fireflies when it is dark.

/** Goes from flower to flower. */
export class Flier extends Animal {
  private goal: Spot | null = null;
  private sits = 0;
  private z = 0.8;
  override readonly when = 'day';
  private readonly kind: 'bees' | 'bees2' | 'butterflies' | 'butterflies2';
  private readonly coat: number;
  constructor(seed: number, at: Spot, kind: Flier['kind'], coat = 0) {
    super(seed);
    [this.x, this.y] = at;
    this.kind = kind;
    this.coat = coat;
  }
  live(dt: number, w: World, me: Me): void {
    this.time += dt;
    const bee = this.kind.startsWith('bees');
    const shy = this.from(me) < 0.7;
    if (this.sits > 0 && !shy) {
      this.sits -= dt;
      this.z = mix(this.z, 0.3, 1 - Math.exp(-dt * 5));
      return;
    }
    if (!this.goal || shy) this.goal = this.look(w, me, shy);
    if (!this.goal) return;
    const [dx, dy] = [this.goal[0] - this.x, this.goal[1] - this.y];
    const far = Math.hypot(dx, dy);
    this.way = near(
      this.way,
      Math.atan2(dy, dx) + Math.sin(this.time * (bee ? 5 : 3.1)) * (far > 0.5 ? (bee ? 0.6 : 1.1) : 0),
      dt * (bee ? 9 : 5),
    );
    this.on(dt, Math.min(bee ? 1.3 : 0.75, 0.15 + far * 1.6));
    const high = far < 0.4 ? 0.32 : 0.62 + Math.sin(this.time * 1.7) * 0.16;
    this.z = mix(this.z, high, 1 - Math.exp(-dt * 2.5));
    if (far > 0.1) return;
    this.goal = null;
    this.sits = (bee ? 1.2 : 2.5) + this.r() * 3.5;
  }
  /** Mostly a flower close by, so that they work their way through a bed. */
  private look(w: World, me: Me, shy: boolean): Spot | null {
    let best: Spot | null = null;
    let least = 1e9;
    for (let k = 0; k < 7; k++) {
      const f = w.flower(this.r());
      if (!f || (shy && Math.hypot(f[0] - me.x, f[1] - me.y) < 1.5)) continue;
      const d = Math.hypot(f[0] - this.x, f[1] - this.y);
      if (d > 0.3 && d < least) [best, least] = [f, d];
    }
    return best;
  }
  draw(art: Art): Standing[] {
    const bee = this.kind.startsWith('bees');
    const beat = bee
      ? Math.floor(this.time * 30) % 2
      : this.sits > 0
        ? 1 + Math.round(0.5 + 0.5 * Math.sin(this.time * 2.2))
        : [0, 1, 2, 1][Math.floor(this.time * 15) % 4];
    const z = this.z + (bee ? Math.sin(this.time * 11) * 0.015 : 0);
    return [
      stand({ x: this.x, y: this.y, z, picture: art(this.kind, this.coat * (bee ? 2 : 3) + beat, this.way), size: bee ? 1.5 : 1.35 }),
    ];
  }
}

/** Hangs in the air over the water's edge, and darts to another spot. */
export class Dragonfly extends Animal {
  override readonly when = 'day';
  private goal: Spot | null = null;
  private hangs = 0;
  private z = 0.5;
  private readonly look: number;
  constructor(seed: number, at: Spot, look: number) {
    super(seed);
    [this.x, this.y] = at;
    this.look = look;
  }
  live(dt: number, w: World, me: Me): void {
    this.time += dt;
    if (this.from(me) < 1) this.hangs = 0;
    if (this.hangs > 0) {
      this.hangs -= dt;
      this.way += Math.sin(this.time * 1.9) * dt * 0.5;
      return;
    }
    this.goal ??= this.next(w, me);
    if (!this.goal) {
      this.hangs = 1;
      return;
    }
    const far = Math.hypot(this.goal[0] - this.x, this.goal[1] - this.y);
    this.way = near(this.way, Math.atan2(this.goal[1] - this.y, this.goal[0] - this.x), dt * 12);
    this.on(dt, Math.min(2.6, 0.2 + far * 4));
    this.z = mix(this.z, 0.34 + 0.3 * Math.abs(Math.sin(this.time)), 1 - Math.exp(-dt * 3));
    if (far > 0.12) return;
    this.goal = null;
    this.hangs = 0.7 + this.r() * 3;
  }
  private next(w: World, me: Me): Spot | null {
    for (let k = 0; k < 14; k++) {
      const a = this.r() * TURN;
      const d = 0.6 + this.r() * 2.6;
      const to: Spot = [this.x + Math.cos(a) * d, this.y + Math.sin(a) * d];
      const edge = w.water(...to);
      if (edge > -1.8 && edge < 0.4 && Math.hypot(to[0] - me.x, to[1] - me.y) > 1.1) return to;
    }
    return null;
  }
  draw(art: Art): Standing[] {
    const beat = Math.floor(this.time * 26) % 2;
    const z = this.z + Math.sin(this.time * 2.7) * 0.02;
    return [stand({ x: this.x, y: this.y, z, picture: art('dragonflies', this.look * 2 + beat, this.way), size: 1.2 })];
  }
}

/** Stands still in the air before one flower after another, and is off again like a dart. */
export class Hummingbird extends Animal {
  override readonly when = 'day';
  private goal: Spot | null = null;
  private drinks = 0;
  private z = 0.6;
  private readonly look: number;
  constructor(seed: number, at: Spot, look: number) {
    super(seed);
    [this.x, this.y] = at;
    this.look = look;
  }
  live(dt: number, w: World, me: Me): void {
    this.time += dt;
    const shy = this.from(me) < 1.3;
    if (this.drinks > 0 && !shy) {
      this.drinks -= dt;
      this.z = mix(this.z, 0.44, 1 - Math.exp(-dt * 4));
      return;
    }
    if (!this.goal || shy) this.goal = this.next(w, me);
    if (!this.goal) return;
    const far = Math.hypot(this.goal[0] - this.x, this.goal[1] - this.y);
    this.way = near(this.way, Math.atan2(this.goal[1] - this.y, this.goal[0] - this.x), dt * 10);
    // it stops a little before the flower, as its bill is long
    if (far > 0.24) this.on(dt, Math.min(3.2, 0.1 + (far - 0.2) * 3));
    this.z = mix(this.z, clamp(0.44 + far * 0.3, 0.44, 1.1), 1 - Math.exp(-dt * 3));
    if (far > 0.3) return;
    this.goal = null;
    this.drinks = 1.4 + this.r() * 3.5;
  }
  private next(w: World, me: Me): Spot | null {
    for (let k = 0; k < 12; k++) {
      const f = w.flower(this.r());
      const far = f ? Math.hypot(f[0] - this.x, f[1] - this.y) : 0;
      if (f && far > 0.5 && (far < 6 || k > 7) && Math.hypot(f[0] - me.x, f[1] - me.y) > 1.6) return f;
    }
    return null;
  }
  draw(art: Art): Standing[] {
    const beat = Math.floor(this.time * 30) % 2;
    const z = this.z + Math.sin(this.time * 4.3) * 0.02;
    return [stand({ x: this.x, y: this.y, z, picture: art('hummingbirds', this.look * 2 + beat, this.way), size: 1.1 })];
  }
}

/** Hops about on the lawn and pecks, flies up when you come near, and settles somewhere else. */
export class Songbird extends Animal {
  override readonly when = 'day';
  private from0: Spot = [0, 0];
  private goal: Spot | null = null;
  private trip = 0;
  private long = 1;
  private hop = 0;
  private wait = 1;
  private pecks = 0;
  private z = 0;
  private readonly look: number;
  constructor(seed: number, at: Spot, look: number) {
    super(seed);
    [this.x, this.y] = at;
    this.way = this.r() * TURN;
    this.look = look;
  }
  get flying(): boolean {
    return !!this.goal;
  }
  live(dt: number, w: World, me: Me): void {
    this.time += dt;
    this.pecks = Math.max(0, this.pecks - dt);
    if (this.goal) {
      this.fly(dt, w, me);
      return;
    }
    if (this.hop > 0) {
      this.hop = Math.max(0, this.hop - dt / 0.18);
      this.on(dt, 0.9);
      this.z = Math.sin(this.hop * Math.PI) * 0.06;
      return;
    }
    this.z = 0;
    if (this.from(me) < 1.9 || !w.lawn(this.x, this.y)) {
      this.away(w, me);
      return;
    }
    if ((this.wait -= dt) > 0) return;
    const what = this.r();
    if (what < 0.06) this.away(w, me);
    else if (what < 0.4) {
      this.pecks = 0.3 + this.r() * 0.5;
      this.wait = this.pecks + 0.2 + this.r();
    } else {
      this.way += (this.r() - 0.5) * 1.7;
      const clear = [0.1, 0.25].every((d) => w.lawn(this.x + Math.cos(this.way) * d, this.y + Math.sin(this.way) * d));
      if (clear) this.hop = 1;
      this.wait = this.r() < 0.5 ? 0.06 : 0.5 + this.r() * 2;
    }
  }
  private away(w: World, me: Me): void {
    for (let k = 0; k < 24; k++) {
      const a = this.r() * TURN;
      const d = 4 + this.r() * 7;
      const to: Spot = [this.x + Math.cos(a) * d, this.y + Math.sin(a) * d];
      if (!w.lawn(...to) || Math.hypot(to[0] - me.x, to[1] - me.y) < 3) continue;
      this.from0 = [this.x, this.y];
      this.goal = to;
      this.long = d;
      this.trip = 0;
      this.way = a;
      return;
    }
    this.wait = 0.5;
  }
  private fly(dt: number, w: World, me: Me): void {
    const to = this.goal!;
    this.trip = Math.min(1, this.trip + (dt * 3.6) / this.long);
    const t = this.trip * this.trip * (3 - 2 * this.trip);
    this.x = mix(this.from0[0], to[0], t);
    this.y = mix(this.from0[1], to[1], t);
    // finches and tits rise and fall as they go
    this.z = Math.sin(this.trip * Math.PI) ** 0.7 * 1.7 + Math.sin(this.time * 7) * 0.05 * Math.min(1, this.trip * 5, (1 - this.trip) * 5);
    if (this.trip < 1) return;
    this.goal = null;
    this.z = 0;
    this.wait = 0.6 + this.r();
    if (!w.lawn(...to) || this.from(me) < 1.9) this.away(w, me);
  }
  draw(art: Art): Standing[] {
    const pose = this.goal ? 2 + (Math.floor(this.time * 17) % 2) : this.pecks && Math.sin(this.time * 16) > -0.2 ? 1 : 0;
    return [stand({ x: this.x, y: this.y, z: this.z, picture: art('songbirds', this.look * 4 + pose, this.way), size: 1.2 })];
  }
}

const FLASH = 0.8;
/** Drifts over the grass in the dark. Each flash is given while it climbs, so that the light draws a hook. */
export class Firefly extends Animal {
  override readonly when = 'night';
  private z = 0.3;
  private next: number;
  private readonly home: Spot;
  constructor(seed: number, at: Spot) {
    super(seed);
    [this.x, this.y] = at;
    this.home = at;
    this.way = this.r() * TURN;
    this.next = this.r() * 6;
  }
  live(dt: number): void {
    this.time += dt;
    this.next -= dt;
    if (this.next < -FLASH) this.next = 5 + this.r() * 2;
    const back = Math.atan2(this.home[1] - this.y, this.home[0] - this.x);
    const far = Math.hypot(this.home[0] - this.x, this.home[1] - this.y);
    this.way = far > 1.6 ? near(this.way, back, dt * 2) : this.way + Math.sin(this.time * 0.9) * dt * 1.4;
    this.on(dt, 0.22);
    this.z = mix(this.z, this.next < 0 ? 0.75 : 0.3 + 0.1 * Math.sin(this.time * 0.6), 1 - Math.exp(-dt * 1.6));
  }
  /** How bright it is, from 0 to 1. */
  get light(): number {
    return this.next < 0 ? Math.sin(Math.min(1, -this.next / FLASH) * Math.PI) ** 0.6 : 0;
  }
  draw(art: Art): Standing[] {
    const { light } = this;
    if (light < 0.02) return [];
    const picture: Picture = art('fireflies', 0, 0);
    return [stand({ x: this.x, y: this.y, z: this.z, picture, size: 0.8 + light * 0.4, solid: light, glow: 1 })];
  }
}
