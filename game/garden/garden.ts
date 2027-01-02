import type { Drawing } from '../village/data.js';
import { Traveler } from '../people/traveler.ts';
import { Flowers, bitmap, bringThings } from './art.ts';
import { Atlas } from './atlas.ts';
import { Beds, firstPlants } from './beds.ts';
import type { Plant } from './beds.ts';
import { Book } from './book.ts';
import { Painter } from './draw.ts';
import type { Ring } from './draw.ts';
import { BUILT_SHEETS, builtOf, decks, riseAt, solids } from './built.ts';
import type { Deck } from './built.ts';
import { Earth, dugOf } from './dig.ts';
import type { Dug } from './dig.ts';
import { SHEETS, flowerOf } from './flowers.ts';
import type { Flower } from './flowers.ts';
import type { Spot } from './geo.ts';
import { uOf, vOf } from './geo.ts';
import { tiles } from './gpu.ts';
import type { GL } from './gpu.ts';
import { Hands } from './hands.ts';
import { HOURS_A_SECOND, keepHour, keptHour, lightAt } from './hour.ts';
import { Keys } from './keys.ts';
import { Life, bringLife } from './life.ts';
import type { World } from './animals.ts';
import { layGround, measure } from './lay.ts';
import type { Ground } from './lay.ts';
import type { Place } from './place.ts';
import { earlier, plantAgain, strokesOf } from './brought.ts';
import { Planting } from './planting.ts';
import type { Change } from './planting.ts';
import { Scene } from './scene.ts';
import { Sight } from './sight.ts';
import { Sound } from './sound.ts';
import { Tray } from './tray.ts';
import { Tread } from './tread.ts';
import { floorOf, floorWith, isOpen } from './walk.ts';
import type { Floor } from './walk.ts';
import { Walker } from './walker.ts';
// The garden as somebody plays it: walking, looking about, planting. What each of these does is in its own file.
const KEY = 'lantern-halt-garden';
const LAYERS = 11;
const TENDED_ALONE = 7; // seconds until flowers grow even if nobody comes to tend them
const LAND = ['lawn', 'soil', 'path', 'bed'] as const;

export interface Needs {
  /** Goes into the house. */
  inside: () => void;
  gl: GL;
  view: HTMLCanvasElement;
  place: Place;
  people: Record<string, Record<string, Drawing>>;
  folders: { garden: string; people: string; sound: string };
  hear: (share: number) => void;
}
interface Parts {
  life: (world: World) => Life;
  painter: Painter;
  scene: Scene;
  me: Walker;
  flowers: Flowers;
  beds: Beds;
  ground: Ground;
  earth: Earth;
}
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, text: string): void => {
  try {
    localStorage.setItem(key, text);
  } catch {
    /* then it lasts until the page is closed */
  }
};

/** Whether a spot, seen from the middle of the picture, is in it or soon will be. */
const nearby = (u: number, v: number): boolean => Math.abs(u) < 9 && Math.abs(v) < 10;

export class Garden {
  hour = keptHour();
  readonly sound: Sound;
  readonly sight: Sight;
  private readonly tread = new Tread();
  private readonly tray: Tray;
  private readonly book: Book;
  private readonly planting: Planting;
  private readonly keys = new Keys(() => {
    this.sight.free = false;
  });
  private rings: (Ring & { age: number })[] = [];
  private time = 0;
  private quietIn = 0;
  private lookIn = 0;
  /** What was set up last. */
  private stood: Plant | null = null;
  /** The ground to walk on without anything that was set up. */
  private floor: Floor;
  private bridges: Deck[] = [];
  /** The ground was dug up, and nobody has looked yet where one can walk now. */
  private fresh = false;

  private readonly needs: Needs;
  readonly parts: Parts;
  readonly life: Life;

  private constructor(needs: Needs, parts: Parts) {
    this.needs = needs;
    this.parts = parts;
    const { view, place, folders } = needs;
    this.sound = new Sound(folders.sound);
    this.sight = new Sight(view, place);
    this.sight.follow(parts.me.x, parts.me.y, 1);
    this.floor = parts.me.floor;
    this.refloor();
    parts.scene.bare = (x, y) => measure(place, parts.ground, 'water', x, y) < 0.05 || measure(place, parts.ground, 'path', x, y) < -0.05;
    this.life = parts.life({
      water: (x, y) => measure(place, parts.ground, 'water', x, y),
      lawn: (x, y) => this.homeAt(x, y) === 'land' && isOpen(parts.me.floor, x, y),
      flower: (pick) => {
        const all = parts.beds.plants;
        const p = all[Math.floor(pick * all.length)];
        return p && !builtOf(p.id) && !dugOf(p.id) ? [p.x, p.y] : null;
      },
      ripple: (x, y, strong) => this.ripple(x, y, strong),
    });
    this.planting = new Planting(parts.beds, {
      home: (x, y) => this.homeAt(x, y),
      dry: (x, y) => {
        const [x0, y0, x1, y1] = place.inner;
        return x > x0 && y > y0 && x < x1 && y < y1 && measure(place, parts.ground, 'water', x, y) > 0.04;
      },
      bar: (d, x, y, r) => this.bar(d, x, y, r),
      dig: (changed) => this.relay(changed),
    });
    this.tray = new Tray(folders.garden, {
      book: () => this.book.open(),
      undo: () => this.step(this.parts.beds.undo()),
      redo: () => this.step(this.parts.beds.redo()),
      done: () => this.choose(null),
      changed: () => this.fetchChosen(),
      turn: () => this.turn(),
      mix: (f) => this.choose(f),
    });
    this.book = new Book(
      folders.garden,
      (f) => this.choose(f),
      () => this.bringOver(),
    );
    document.body.append(this.tray.el);
    new Hands(view, () => this.sight.eye, {
      tap: (at) => this.tap(at),
      grab: (at) => {
        if (!this.tray.open) return false;
        this.planting.begin();
        this.plant(at, true);
        return true;
      },
      drag: (at) => this.plant(at, true),
      drop: () => this.planted(),
      moved: (du, dv) => this.sight.move(du, dv),
      zoom: (by) => this.sight.zoomBy(by),
    });
    this.listen();
  }

  /** Fetches everything that has to be there at the first look. */
  static async bring(needs: Needs): Promise<Garden> {
    const { gl, place, people, folders, hear } = needs;
    const atlas = new Atlas(gl, LAYERS);
    const flowers = new Flowers(folders.garden, atlas, { ...SHEETS, ...BUILT_SHEETS });
    const ground = layGround(place);
    const beds = new Beds();
    if (!beds.read(read(KEY))) beds.start(firstPlants([...place.beds, ...place.wild], (id) => flowerOf(id)?.apart));
    const earth = new Earth(place, ground);
    earth.change(beds.plants, beds.plants);
    const me = new Walker(floorOf(place, ground), place.start, { atlas, folder: folders.people, people });
    let done = 0;
    // what is seen first has to be here; the rest comes while you walk
    const [u, v] = [uOf(...place.start.at), vOf(...place.start.at)];
    const first = beds.plants.filter((p) => flowers.has(p.id) && nearby(uOf(p.x, p.y) - u, vOf(p.x, p.y) - v));
    const wanted = new Map(first.map((p) => [`${p.id} ${p.color}`, p]));
    const all = LAND.length + wanted.size + 6;
    const step = (by = 1): void => {
      done += by;
      hear(done / all);
    };
    const [land, things, animals] = await Promise.all([
      Promise.all(
        LAND.map(async (name) => {
          const b = await bitmap(`${folders.garden}/land/${name}.webp`);
          step();
          return [name, tiles(gl, b)] as const;
        }),
      ),
      bringThings(`${folders.garden}/things`, atlas, () => step()),
      bringLife(`${folders.garden}/life`, atlas),
      me.dressed().then(() => step()),
      ...[...wanted.values()].map((p) =>
        flowers
          .bring(p.id, p.color)
          .catch(() => null)
          .then(() => step()),
      ), // one flower that is missing keeps nobody out
    ]);
    const scene = new Scene(place, things, flowers);
    for (const p of beds.plants) scene.add(p);
    flowers.onGone = () => scene.refresh();
    const painter = new Painter(
      gl,
      place,
      ground,
      Object.fromEntries(land) as Record<(typeof LAND)[number], WebGLTexture>,
      atlas,
      scene.lamps,
    );
    painter.ponds = earth.ponds;
    const life = (world: World): Life => new Life(animals, world, place.water[0].at, place.rabbits ?? []);
    return new Garden(needs, { painter, scene, me, flowers, beds, ground, earth, life });
  }

  private listen(): void {
    const el = (id: string): HTMLElement => document.getElementById(id)!;
    addEventListener('pointerdown', () => this.sound.wake(), { capture: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.keep();
    });
    el('plant').addEventListener('click', () => this.book.open());
    el('back').addEventListener('click', () => {
      this.sight.free = false;
    });
    Traveler.on(() => void this.parts.me.dressed());
  }

  /** What can grow at a spot. */
  private homeAt(x: number, y: number): 'land' | 'edge' | 'water' | null {
    const { place } = this.needs;
    const [x0, y0, x1, y1] = place.inner;
    const at = (what: 'path' | 'water'): number => measure(place, this.parts.ground, what, x, y);
    const taken = place.things.some((t) => {
      const { round, box, deck } = place.kinds[t.is];
      const [dx, dy] = [x - t.at[0], y - t.at[1]];
      const b = box ?? deck;
      return round ? Math.hypot(dx, dy) < round * (t.size ?? 1) * 0.8 : b ? dx > b[0] && dx < b[2] && dy > b[1] && dy < b[3] : false;
    });
    const water = at('water');
    if (x < x0 || y < y0 || x > x1 || y > y1 || taken || (water > 0 && at('path') < 0.02)) return null;
    return water < -0.16 ? 'water' : water < 0.1 ? null : water < 1 ? 'edge' : 'land';
  }

  /** Why a patch cannot be dug here, or null if it can. */
  private bar(d: Dug, x: number, y: number, r: number): string | null {
    const { place } = this.needs;
    const [x0, y0, x1, y1] = place.inner;
    const pond = d.id === 'pond';
    const edge = pond ? r + 0.35 : 0;
    if (x < x0 + edge || y < y0 + edge || x > x1 - edge || y > y1 - edge) return 'That is too near the fence.';
    const far = pond ? r + 0.3 : -0.1;
    const stands = place.things.some((t) => {
      const { round, box, deck } = place.kinds[t.is];
      const [dx, dy] = [x - t.at[0], y - t.at[1]];
      const b = box ?? deck;
      if (b) return Math.hypot(dx - Math.max(b[0], Math.min(b[2], dx)), dy - Math.max(b[1], Math.min(b[3], dy))) < Math.max(far, 0.01);
      return !!round && Math.hypot(dx, dy) < round * (t.size ?? 1) + far;
    });
    const mine = this.parts.beds.plants.some((p) => {
      const b = pond && builtOf(p.id);
      return b && !b.deck && Math.hypot(p.x - x, p.y - y) < r + 0.2;
    });
    if (stands || mine) return 'Something stands there already.';
    return !pond && measure(place, this.parts.ground, 'water', x, y) < 0.05
      ? 'A path needs dry ground. Set up a bridge over the water.'
      : null;
  }
  private relay(changed: readonly Plant[]): void {
    const { beds, earth, painter, scene } = this.parts;
    const rows = earth.change(beds.plants, changed);
    if (!rows) return;
    painter.dug(rows);
    painter.ponds = earth.ponds;
    scene.refresh();
    this.fresh = true;
  }
  /** Looks anew where one can walk. Whoever stands in the way steps aside. */
  private refloor(): void {
    const { me, beds, ground } = this.parts;
    if (this.fresh) this.floor = floorOf(this.needs.place, ground);
    this.fresh = false;
    this.bridges = decks(beds.plants);
    me.floor = floorWith(this.floor, solids(beds.plants), this.bridges);
    if (!isOpen(me.floor, me.x, me.y)) me.go(me.x, me.y);
  }

  say(words: string, seconds = 2.6): void {
    const el = document.getElementById('say')!;
    el.textContent = words;
    el.classList.add('on');
    this.quietIn = seconds;
  }

  private choose(flower: Flower | null): void {
    document.querySelector('footer')!.hidden = !!flower;
    if (!flower) {
      this.tray.hide();
      this.keep();
      return;
    }
    this.tray.show(flower);
    this.fetchChosen();
    this.say(
      flower.dug
        ? 'Draw on the lawn with your finger.'
        : flower.built
          ? flower.built.long
            ? 'Draw a line where it should stand.'
            : 'Tap where it should stand.'
          : flower.home === 'water'
            ? 'Tap the pond, or draw a line over it.'
            : 'Tap where they should grow, or draw a line.',
      4,
    );
  }
  private fetchChosen(): void {
    const { flower, color } = this.tray;
    if (!flower || flower.dug) return;
    const colors = flower.built?.deck
      ? [color, (color + 1) % flower.built.ways] // these pictures are large
      : flower.built
        ? Array.from({ length: flower.built.ways }, (_, k) => k)
        : color < 0
          ? flower.colors.map((_, k) => k)
          : [color];
    const { flowers, scene } = this.parts;
    for (const [id, c] of flower.mix?.map((k) => [k.flower.id, k.color] as const) ?? colors.map((c) => [flower.id, c] as const)) {
      flowers.bring(id, c).then(
        () => scene.refresh(),
        () => this.say('That flower did not arrive. Check your connection, and choose it again.', 4),
      );
    }
  }

  private tap(at: Spot): void {
    if (this.tray.open) {
      this.planting.begin();
      this.plant(at, false);
      this.planted();
      return;
    }
    const { me } = this.parts;
    this.sight.free = false;
    const { door } = this.needs.place;
    const up = vOf(...at) - vOf(...door.at); // the leaf of the door is seen above its step
    if (Math.abs(uOf(...at) - uOf(...door.at)) < 0.45 && up > 0 && up < 1.5) {
      this.goIn();
      return;
    }
    if (measure(this.needs.place, this.parts.ground, 'water', ...at) < 0) this.ripple(at[0], at[1], 0.7);
    if (!me.go(...at)) this.say('There is no way over there.');
  }

  /** Walks to the door of the house, and in. */
  goIn(): void {
    const inside = (): void => {
      this.keep();
      this.sound.play('knock', 0.3);
      this.needs.inside();
    };
    if (!this.parts.me.go(...this.needs.place.door.at, inside)) inside();
  }

  private plant(at: Spot, dragging: boolean): void {
    const { flower, color, way } = this.tray;
    if (!flower) return;
    const c = this.planting.touch(at, { flower, color, way }, dragging);
    this.show(c, way === 'move' || flower.built ? -1 : TENDED_ALONE);
    if (c.why) this.say(c.why);
    if (flower.dug) {
      if (c.put.length && flower.id === 'pond') this.ripple(at[0], at[1], 0.8);
    } else if (c.put.length && flower.built && way === 'one') {
      this.stood = c.put.at(-1)!;
      if (flower.built.deck) {
        this.tray.color = this.stood.color;
        this.fetchChosen();
      }
      this.sound.play('knock', 0.22, 0.9 + Math.random() * 0.3);
    } else if (c.put.length && way !== 'move') this.tend(c.put, at, flower.home === 'water');
  }
  /** Turns what was set up last. What is set up next is turned the same way. */
  private turn(): void {
    const { flower } = this.tray;
    if (!flower?.built) return;
    const { ways } = flower.built;
    this.tray.color = (Math.max(0, this.tray.color) + 1) % ways;
    this.fetchChosen();
    const c = this.stood?.id === flower.id ? this.planting.turn(this.stood, ways) : null;
    if (!c) return;
    [this.stood] = c.put;
    this.tray.color = this.stood.color;
    this.fetchChosen();
    this.show(c, -1);
    this.planted();
  }
  /** Plants again what was planted in Sunday Garden. */
  private bringOver(): void {
    const c = plantAgain(strokesOf(earlier()), this.planting);
    this.show(c, 0);
    this.planted();
    const last = c.put.findLast((p) => flowerOf(p.id));
    if (last) this.choose(flowerOf(last.id)!);
    this.say(c.put.length ? 'Your Sunday Garden is planted here now.' : 'There is no room for it among what grows here.', 5);
  }
  private planted(): void {
    this.planting.done();
    if (this.fresh) this.refloor();
    this.tray.steps(this.parts.beds.canUndo, this.parts.beds.canRedo);
    this.keep();
  }
  /** The traveler goes to what was just planted, kneels, and it grows. */
  private tend(plants: Plant[], at: Spot, wet: boolean): void {
    const { me, scene } = this.parts;
    if (wet) this.ripple(at[0], at[1], 0.5);
    const near = Math.hypot(me.x - at[0], me.y - at[1]);
    const begin = (): void => {
      me.work(1.3, at);
      scene.tend(plants);
      this.sound.play('knock', 0.12, 1.5);
    };
    if (near < 1.1) {
      begin();
      return;
    }
    // stops a step before them, so as not to stand on them
    const k = (near - 0.6) / near;
    me.go(me.x + (at[0] - me.x) * k, me.y + (at[1] - me.y) * k, begin);
  }
  private show(c: Change, wait: number): void {
    for (const p of c.put) this.parts.scene.add(p, wait);
    for (const p of c.took) this.parts.scene.remove(p);
    if ([...c.put, ...c.took].some((p) => builtOf(p.id))) this.refloor();
  }
  /** Something was taken back, or done again. */
  private step(c: Change | null): void {
    if (!c) return;
    this.relay([...c.put, ...c.took]);
    this.show(c, 0);
    if (this.fresh) this.refloor();
    this.tray.steps(this.parts.beds.canUndo, this.parts.beds.canRedo);
    this.keep();
  }

  /** Fetches the flowers about the traveler and in the picture that are not here yet. One that did not arrive is asked for again a little later. */
  private gather(): void {
    const { scene, flowers } = this.parts;
    const { u, v } = this.sight.eye;
    for (const p of scene.missing((q) => nearby(uOf(q.x, q.y) - u, vOf(q.x, q.y) - v)).slice(0, 8)) {
      if (!flowers.has(p.id)) continue;
      flowers.bring(p.id, p.color).then(
        () => scene.refresh(),
        () => undefined,
      );
    }
  }

  ripple(x: number, y: number, strong: number): void {
    this.rings.unshift({ x, y, r: 0.05, strong, age: 0 });
    this.rings.length = Math.min(this.rings.length, 8);
  }
  keep(): void {
    write(KEY, this.parts.beds.write());
    keepHour(this.hour);
  }

  live(dt: number): void {
    const { me, scene, ground } = this.parts;
    this.time += dt;
    this.hour = (this.hour + dt * HOURS_A_SECOND) % 24;
    const { steer } = this.keys;
    me.live(dt, steer);
    me.rise = this.bridges.reduce((z, d) => Math.max(z, riseAt(d, me.x, me.y)), 0);
    this.tread.live(dt, me.x, me.y, me.walking || !!steer[0] || !!steer[1]);
    scene.live(dt, me.drawn());
    this.life.live(dt, me, lightAt(this.hour).dusk);
    for (const r of this.rings) {
      r.age += dt;
      r.r += dt * 0.55;
      r.strong *= Math.exp(-dt * 1.5);
    }
    this.rings = this.rings.filter((r) => r.age < 3);
    this.sight.live(dt, me.x, me.y);
    if ((this.lookIn -= dt) <= 0) {
      this.lookIn = 0.4;
      this.gather();
    }
    document.getElementById('back')!.hidden = !this.sight.free || this.sight.near(me.x, me.y);
    if (this.quietIn > 0 && (this.quietIn -= dt) <= 0) document.getElementById('say')!.classList.remove('on');
    this.sound.live(lightAt(this.hour).dusk, measure(this.needs.place, ground, 'water', me.x, me.y));
  }

  draw(): void {
    const me = this.parts.me.drawn();
    this.parts.painter.frame(
      this.parts.scene.list([...(me ? [me] : []), ...this.life.draw(lightAt(this.hour).dusk)]),
      this.sight.fit(),
      lightAt(this.hour),
      this.rings,
      this.tread.numbers,
      this.time,
    );
  }
}
