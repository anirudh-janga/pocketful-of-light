import type { Drawing } from '../village/data.js';
import { Flowers, bringThings } from '../garden/art.ts';
import { Atlas } from '../garden/atlas.ts';
import { Pictures } from '../garden/pictures.ts';
import type { Standing } from '../garden/pictures.ts';
import type { GL } from '../garden/gpu.ts';
import type { Spot } from '../garden/geo.ts';
import { uOf, vOf } from '../garden/geo.ts';
import { Hands } from '../garden/hands.ts';
import { keptHour, lightAt, keepHour, HOURS_A_SECOND } from '../garden/hour.ts';
import { Keys } from '../garden/keys.ts';
import { layGround } from '../garden/lay.ts';
import { Scene } from '../garden/scene.ts';
import { Sight } from '../garden/sight.ts';
import { Sound } from '../garden/sound.ts';
import { floorOf } from '../garden/walk.ts';
import { Walker } from '../garden/walker.ts';
import { shotWith } from './album.ts';
import { frameAt, readFrames, writeFrames } from './frames.ts';
import { Hanging } from './hang.ts';
import { pickShot } from './picker.ts';
import { LIGHTS, ROOM, STREET_DOOR, WALLS } from './room.ts';
// The traveler at home: walks about the room, hangs pictures, and goes out by one of the two doors.
type To = 'garden' | 'village';
const DOORS: Record<To, { at: Spot }> = { garden: ROOM.door, village: STREET_DOOR };
const KEY = 'lantern-halt-frames';
const LAYERS = 3;
/** On an upright phone you see half the room, and it follows you; otherwise all of it. */
const near = (): number => (innerWidth < innerHeight ? 1.9 : 1.6);

export interface Needs {
  gl: GL;
  view: HTMLCanvasElement;
  people: Record<string, Record<string, Drawing>>;
  folders: { room: string; people: string; sound: string };
  hear: (share: number) => void;
  /** Goes out by a door. */
  out: (to: To) => void;
}
interface Parts {
  pictures: Pictures;
  scene: Scene;
  me: Walker;
  hanging: Hanging;
  /** A round shadow for the traveler, who is drawn and not modeled: lent by the table, and made small. */
  shadow: Standing;
}

export class Indoors {
  hour = keptHour();
  readonly sound: Sound;
  readonly sight: Sight;
  readonly parts: Parts;
  /** The picture in each frame, by its id. */
  readonly frames: (number | null)[];
  private readonly needs: Needs;
  private readonly keys = new Keys();
  private left = false;

  private constructor(needs: Needs, parts: Parts, frames: (number | null)[]) {
    this.needs = needs;
    this.parts = parts;
    this.frames = frames;
    this.sound = new Sound(needs.folders.sound);
    this.sight = new Sight(needs.view, ROOM, near());
    this.sight.live(0, 0, 0);
    this.sight.follow(parts.me.x, parts.me.y, 1);
    new Hands(needs.view, () => this.sight.eye, {
      tap: (at) => this.tap(at),
      grab: () => false,
      drag: () => undefined,
      drop: () => undefined,
      moved: (du, dv) => this.sight.move(du, dv),
      zoom: (by) => this.sight.zoomBy(by),
    });
  }

  static async bring(needs: Needs): Promise<Indoors> {
    const { gl, people, folders, hear } = needs;
    const atlas = new Atlas(gl, LAYERS);
    const me = new Walker(floorOf(ROOM, layGround(ROOM)), comesIn(), { atlas, folder: folders.people, people });
    const hanging = new Hanging(gl, WALLS);
    let text: string | null = null;
    try {
      text = localStorage.getItem(KEY);
    } catch {
      /* then the frames are empty */
    }
    const frames = readFrames(text, WALLS.frames.length);
    let done = 0;
    const step = (): void => hear(++done / (3 + frames.length));
    const [things] = await Promise.all([
      bringThings(folders.room, atlas, step),
      me.dressed().then(step),
      ...frames.map(async (id, k) => {
        const shot = id === null ? undefined : await shotWith(id);
        // a picture that was thrown away, or cannot be read, leaves its frame empty
        if (shot) await hanging.hang(k, shot).catch(() => undefined);
        step();
      }),
    ]);
    const scene = new Scene(ROOM, things, new Flowers('', atlas, {}));
    const pictures = new Pictures(gl, atlas, LIGHTS);
    return new Indoors(
      needs,
      { pictures, scene, me, hanging, shadow: scene.list([]).find((s) => s.picture === things.get('table'))! },
      frames,
    );
  }

  private tap(at: Spot): void {
    const k = frameAt(WALLS, uOf(...at), vOf(...at));
    const { me } = this.parts;
    if (k >= 0) {
      void this.choose(k);
      return;
    }
    for (const [to, { at: door }] of Object.entries(DOORS) as [To, { at: Spot }][]) {
      // a door is tapped on its leaf, which is seen above its step
      const [u, v] = [uOf(...at) - uOf(...door), vOf(...at) - vOf(...door)];
      if (Math.abs(u) < 0.4 && v > -0.25 && v < (to === 'garden' ? 1.25 : 0.25)) {
        this.leave(to);
        return;
      }
    }
    this.sight.free = false;
    me.go(...at);
  }

  /** Walks to a door and out. */
  leave(to: To): void {
    const { at } = DOORS[to];
    const go = (): void => {
      if (this.left) return;
      this.left = true;
      keepHour(this.hour);
      this.sound.play('knock', 0.3);
      this.needs.out(to);
    };
    if (!this.parts.me.go(...at, go)) go();
  }

  private async choose(frame: number): Promise<void> {
    const shot = await pickShot(this.frames[frame] !== null, () => this.leave('village'));
    if (shot === undefined) return;
    await this.parts.hanging.hang(frame, shot);
    this.frames[frame] = shot?.id ?? null;
    try {
      localStorage.setItem(KEY, writeFrames(this.frames));
    } catch {
      /* then it hangs until the page is closed */
    }
  }

  live(dt: number): void {
    const { me, scene } = this.parts;
    this.hour = (this.hour + dt * HOURS_A_SECOND) % 24;
    me.live(dt, this.keys.steer);
    scene.live(dt, me.drawn());
    this.sight.live(dt, me.x, me.y);
    this.sound.live(lightAt(this.hour).dusk, 9, 0.35);
  }

  draw(): void {
    const me = this.parts.me.drawn();
    const { pictures, scene, hanging, shadow } = this.parts;
    const eye = this.sight.fit();
    const hour = lightAt(this.hour);
    const all = scene.list(me ? [me] : []);
    pictures.clear([0.11, 0.085, 0.07]);
    pictures.plain(
      all.filter((s) => s.flat),
      eye,
      hour,
    );
    hanging.draw(eye, hour);
    const shadows = all.filter((s) => s.picture.shadow);
    if (me) shadows.push({ ...shadow, x: me.x, y: me.y, u: me.u, v: me.v, size: 0.36 });
    pictures.shadows(shadows, eye, hour, 0.3);
    pictures.plain(
      all.filter((s) => !s.flat),
      eye,
      hour,
    );
  }
}

/** Where you come in: by the door that leads to where you were. */
function comesIn(): { at: Spot; way: number } {
  return document.referrer.includes('garden') ? { at: ROOM.door.at, way: -Math.PI / 2 } : ROOM.start;
}
