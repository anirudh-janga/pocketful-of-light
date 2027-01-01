import type { Drawing } from '../village/data.js';
import { Traveler } from '../people/traveler.ts';
import { Flowers, bitmap, bringThings } from './art.ts';
import { Atlas } from './atlas.ts';
import { Beds, firstPlants } from './beds.ts';
import type { Plant } from './beds.ts';
import { Book } from './book.ts';
import { Painter } from './draw.ts';
import type { Ring } from './draw.ts';
import { SHEETS, flowerOf } from './flowers.ts';
import type { Flower } from './flowers.ts';
import type { Spot } from './geo.ts';
import { tiles } from './gpu.ts';
import type { GL } from './gpu.ts';
import { Hands } from './hands.ts';
import { lightAt } from './hour.ts';
import { layGround, measure } from './lay.ts';
import type { Ground } from './lay.ts';
import type { Place } from './place.ts';
import { Planting } from './planting.ts';
import type { Change } from './planting.ts';
import { Scene } from './scene.ts';
import { Sight } from './sight.ts';
import { Sound } from './sound.ts';
import { Tray } from './tray.ts';
import { Tread } from './tread.ts';
import { floorOf } from './walk.ts';
import { Walker } from './walker.ts';
// The garden as somebody plays it: walking, looking about, planting. What each of these does is in its own file.
const KEY = 'lantern-halt-garden';
const HOUR_KEY = 'lantern-halt-hour';
const HOURS_A_SECOND = 1 / 150; // an hour there is two and a half minutes
const LAYERS = 10;
const TENDED_ALONE = 7; // seconds until flowers grow even if nobody comes to tend them
const LAND = ['lawn', 'soil', 'path', 'bed'] as const;

export interface Needs {
  gl: GL;
  view: HTMLCanvasElement;
  place: Place;
  people: Record<string, Record<string, Drawing>>;
  folders: { garden: string; people: string; sound: string };
  hear: (share: number) => void;
}
interface Parts {
  painter: Painter;
  scene: Scene;
  me: Walker;
  flowers: Flowers;
  beds: Beds;
  ground: Ground;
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

export class Garden {
  hour = Number(read(HOUR_KEY) ?? 10) % 24 || 10;
  readonly sound: Sound;
  readonly sight: Sight;
  private readonly tread = new Tread();
  private readonly tray: Tray;
  private readonly book: Book;
  private readonly planting: Planting;
  private readonly keys = new Set<string>();
  private rings: (Ring & { age: number })[] = [];
  private time = 0;
  private quietIn = 0;

  private readonly needs: Needs;
  readonly parts: Parts;

  private constructor(needs: Needs, parts: Parts) {
    this.needs = needs;
    this.parts = parts;
    const { view, place, folders } = needs;
    const pictures = `${folders.garden}/book`;
    this.sound = new Sound(folders.sound);
    this.sight = new Sight(view, place);
    this.sight.follow(parts.me.x, parts.me.y, 1);
    this.planting = new Planting(parts.beds, { home: (x, y) => this.homeAt(x, y) });
    this.tray = new Tray(pictures, {
      book: () => this.book.open(),
      undo: () => this.undo(),
      done: () => this.choose(null),
      changed: () => this.fetchChosen(),
    });
    this.book = new Book(pictures, (f) => this.choose(f));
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
    const flowers = new Flowers(`${folders.garden}/flowers`, atlas, SHEETS);
    const ground = layGround(place);
    const beds = new Beds();
    if (!beds.read(read(KEY))) beds.start(firstPlants([...place.beds, ...place.wild], (id) => flowerOf(id)?.apart));
    const me = new Walker(floorOf(place, ground), place.start, { atlas, folder: folders.people, people });
    let done = 0;
    const wanted = new Map(beds.plants.filter((p) => flowers.has(p.id)).map((p) => [`${p.id} ${p.color}`, p]));
    const all = LAND.length + wanted.size + 6;
    const step = (by = 1): void => {
      done += by;
      hear(done / all);
    };
    const [land, things] = await Promise.all([
      Promise.all(
        LAND.map(async (name) => {
          const b = await bitmap(`${folders.garden}/land/${name}.webp`);
          step();
          return [name, tiles(gl, b)] as const;
        }),
      ),
      bringThings(`${folders.garden}/things`, atlas, () => step()),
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
    const painter = new Painter(
      gl,
      place,
      ground,
      Object.fromEntries(land) as Record<(typeof LAND)[number], WebGLTexture>,
      atlas,
      scene.lamps,
    );
    return new Garden(needs, { painter, scene, me, flowers, beds, ground });
  }

  private listen(): void {
    const el = (id: string): HTMLElement => document.getElementById(id)!;
    const names: Record<string, string> = {
      ArrowUp: 'w',
      ArrowLeft: 'a',
      ArrowDown: 's',
      ArrowRight: 'd',
      KeyW: 'w',
      KeyA: 'a',
      KeyS: 's',
      KeyD: 'd',
    };
    addEventListener('keydown', (e) => {
      const k = names[e.code];
      if (!k || e.metaKey || e.ctrlKey || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      this.keys.add(k);
      this.sight.free = false;
    });
    addEventListener('keyup', (e) => this.keys.delete(names[e.code]));
    addEventListener('blur', () => this.keys.clear());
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
    this.say(flower.home === 'water' ? 'Tap the pond, or draw a line over it.' : 'Tap where they should grow, or draw a line.', 4);
  }
  private fetchChosen(): void {
    const { flower, color } = this.tray;
    if (!flower) return;
    const colors = color < 0 ? flower.colors.map((_, k) => k) : [color];
    const { flowers, scene } = this.parts;
    for (const c of colors) {
      flowers.bring(flower.id, c).then(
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
    if (measure(this.needs.place, this.parts.ground, 'water', ...at) < 0) this.ripple(at[0], at[1], 0.7);
    if (!me.go(...at)) this.say('There is no way over there.');
  }

  private plant(at: Spot, dragging: boolean): void {
    const { flower, color, way } = this.tray;
    if (!flower) return;
    const c = this.planting.touch(at, { flower, color, way }, dragging);
    this.show(c, TENDED_ALONE);
    if (c.why) this.say(c.why);
    if (c.put.length) this.tend(c.put, at, flower.home === 'water');
  }
  private planted(): void {
    this.planting.done();
    this.tray.canUndo = this.parts.beds.canUndo;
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
  }
  private undo(): void {
    const c = this.parts.beds.undo();
    if (!c) return;
    this.show(c, 0);
    this.tray.canUndo = this.parts.beds.canUndo;
    this.keep();
  }

  ripple(x: number, y: number, strong: number): void {
    this.rings.unshift({ x, y, r: 0.05, strong, age: 0 });
    this.rings.length = Math.min(this.rings.length, 8);
  }
  keep(): void {
    write(KEY, this.parts.beds.write());
    write(HOUR_KEY, this.hour.toFixed(3));
  }

  live(dt: number): void {
    const { me, scene, ground } = this.parts;
    this.time += dt;
    this.hour = (this.hour + dt * HOURS_A_SECOND) % 24;
    const key = (a: string, b: string): number => Number(this.keys.has(a)) - Number(this.keys.has(b));
    const steer = [key('d', 'a'), key('w', 's')] as const;
    me.live(dt, steer);
    this.tread.live(dt, me.x, me.y, me.walking || !!steer[0] || !!steer[1]);
    scene.live(dt, me.drawn());
    for (const r of this.rings) {
      r.age += dt;
      r.r += dt * 0.55;
      r.strong *= Math.exp(-dt * 1.5);
    }
    this.rings = this.rings.filter((r) => r.age < 3);
    this.sight.live(dt, me.x, me.y);
    document.getElementById('back')!.hidden = !this.sight.free || this.sight.near(me.x, me.y);
    if (this.quietIn > 0 && (this.quietIn -= dt) <= 0) document.getElementById('say')!.classList.remove('on');
    this.sound.live(lightAt(this.hour).dusk, measure(this.needs.place, ground, 'water', me.x, me.y));
  }

  draw(): void {
    const me = this.parts.me.drawn();
    this.parts.painter.frame(
      this.parts.scene.list(me ? [me] : []),
      this.sight.fit(),
      lightAt(this.hour),
      this.rings,
      this.tread.numbers,
      this.time,
    );
  }
}
