import type { Drawing } from '../village/data.js';
import { Traveler } from '../people/traveler.ts';
import { bitmap } from './art.ts';
import type { Picture } from './art.ts';
import type { Atlas } from './atlas.ts';
import { stand } from './pictures.ts';
import type { Standing } from './pictures.ts';
import { turned } from './geo.ts';
import type { Spot } from './geo.ts';
import { isOpen, wayTo } from './walk.ts';
import type { Floor } from './walk.ts';
// The traveler in a garden: walks where you tap or steer, and can be busy with the hands for a moment.
const PACE = 2.5;
const STRIDE = 0.76;
const TURN = Math.PI / 6;
const SIDES = 16;
// which drawing shows what
const [STANDS, WORKS, WORKS_ON, BLINKS] = [8, 9, 10, 13];

type Frames = Map<string, Picture>;

/** Lays the drawings of one traveler on the sheets. */
async function dress(atlas: Atlas, folder: string, who: string, drawings: Record<string, Drawing>): Promise<Frames> {
  const cell = atlas.add(await bitmap(`${folder}/${who}.webp`, true));
  if (!cell) throw new Error('There is no room for the traveler');
  return new Map(
    Object.entries(drawings).map(([name, [x, y, w, h, left, top, ppu]]) => [
      name,
      { cell: { layer: cell.layer, x: cell.x + x, y: cell.y + y, w, h }, x: -left * ppu, y: top * ppu, ppu },
    ]),
  );
}

export class Walker {
  x: number;
  y: number;
  /** The way they face, and the way they are turning to. */
  face: number;
  private to: number;
  private side = 0;
  private step = 0;
  private way: Spot[] = [];
  private then: (() => void) | null = null;
  private busy = 0;
  private time = 0;
  private frames: Frames | null = null;
  private readonly wardrobe = new Map<string, Promise<Frames>>();

  /** How high the ground is under their feet. */
  rise = 0;
  /** Where there is room to walk. It changes when something is set up. */
  floor: Floor;
  private readonly art: { atlas: Atlas; folder: string; people: Record<string, Record<string, Drawing>> };

  constructor(
    floor: Floor,
    start: { at: Spot; way: number },
    art: { atlas: Atlas; folder: string; people: Record<string, Record<string, Drawing>> },
  ) {
    this.floor = floor;
    this.art = art;
    [this.x, this.y] = start.at;
    this.face = this.to = start.way;
  }

  /** Puts on the looks of whoever was chosen, now and after each later choice. */
  async dressed(): Promise<void> {
    const { who } = Traveler;
    const { atlas, folder, people } = this.art;
    if (!this.wardrobe.has(who)) this.wardrobe.set(who, dress(atlas, folder, who, people[who]));
    const frames = await this.wardrobe.get(who)!;
    if (who === Traveler.who) this.frames = frames;
  }

  get walking(): boolean {
    return this.way.length > 0;
  }

  /** Walks to a spot, and then does something. False if there is no way. */
  go(x: number, y: number, then?: () => void): boolean {
    const way = wayTo(this.floor, [this.x, this.y], [x, y]);
    if (!way) return false;
    this.way = way;
    this.then = then ?? null;
    return true;
  }
  /** Is busy with the hands for some seconds, facing a spot. */
  work(seconds: number, at: Spot): void {
    this.busy = seconds;
    this.to = Math.atan2(at[1] - this.y, at[0] - this.x);
  }

  /** `steer` is which way the keys ask for, as the eye sees it: right and up. */
  live(dt: number, steer: readonly [number, number]): void {
    this.time += dt;
    this.busy = Math.max(0, this.busy - dt);
    let dx = 0;
    let dy = 0;
    const [right, up] = steer;
    if (right || up) {
      this.way = [];
      this.then = null;
      dx = right * Math.cos(TURN) - up * Math.sin(TURN);
      dy = right * Math.sin(TURN) + up * Math.cos(TURN);
    } else if (this.way.length) {
      dx = this.way[0][0] - this.x;
      dy = this.way[0][1] - this.y;
    }
    const left = Math.hypot(dx, dy);
    if (this.way.length && left < 0.05) {
      this.way.shift();
      if (!this.way.length) {
        const f = this.then;
        this.then = null;
        f?.();
      }
      dx = dy = 0;
    }
    const gone = dx || dy ? this.forward(dx / left, dy / left, this.way.length ? Math.min(PACE * dt, left) : PACE * dt) : 0;
    this.step = gone > 0.1 * dt ? this.step + gone / STRIDE : 0;
    this.face += turned(this.to - this.face) * Math.min(1, dt * 12);
  }

  private forward(dx: number, dy: number, far: number): number {
    this.to = Math.atan2(dy, dx);
    let x = this.x + dx * far;
    let y = this.y + dy * far;
    // whoever stands where a pond was just dug may walk out of it
    if (!isOpen(this.floor, x, y) && isOpen(this.floor, this.x, this.y)) {
      // slides along whatever is in the way
      if (isOpen(this.floor, x, this.y)) y = this.y;
      else if (isOpen(this.floor, this.x, y)) x = this.x;
      else return 0;
    }
    const gone = Math.hypot(x - this.x, y - this.y);
    this.x = x;
    this.y = y;
    return gone;
  }

  drawn(): Standing | null {
    if (!this.frames) return null;
    const g = (this.face - TURN) / (Math.PI / 8);
    // keeps to a side until they have clearly turned to the next, so that nobody flickers
    if (Math.abs(turned(((g - this.side) * Math.PI) / 8)) > (0.62 * Math.PI) / 8) this.side = ((Math.round(g) % SIDES) + SIDES) % SIDES;
    const pose = this.step
      ? Math.floor(this.step * 8) % 8
      : this.busy
        ? Math.sin(this.time * 6) > 0
          ? WORKS
          : WORKS_ON
        : this.time % 4.1 < 0.14
          ? BLINKS
          : STANDS;
    const picture = this.frames.get(`${this.side}_${pose}`);
    return picture ? stand({ x: this.x, y: this.y, z: this.rise, picture, size: 1 }) : null;
  }
}
