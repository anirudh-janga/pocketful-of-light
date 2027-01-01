import type { Atlas } from './atlas.ts';
import type { Picture } from './art.ts';
import { Duck, Fish, Flier, Rabbit } from './animals.ts';
import type { Animal, Art, Me, World } from './animals.ts';
import { chance } from './geo.ts';
import type { Spot } from './geo.ts';
import type { Standing } from './pictures.ts';
// The animals of the garden: a duck family and goldfish in the pond, rabbits on the lawn, bees and butterflies wherever flowers stand.
// They go about on their own, and make way for the traveler. None of them wants anything.

/** What the packer writes for each kind: the size of a picture and its foot, how many ways it faces and how many rows of coats and poses. */
type Herd = { w: number; h: number; x: number; y: number; ways: number; rows: number; ppu: number };
type Herds = Record<string, Herd>;
const TURN = Math.PI * 2;

/** The pictures of every animal, brought in once. */
export async function bringLife(folder: string, atlas: Atlas): Promise<Art> {
  const herds = (await (await fetch(`${folder}/life.json`)).json()) as Herds;
  const all = new Map<string, Picture[]>();
  await Promise.all(
    Object.entries(herds).map(async ([kind, d]) => {
      const answer = await fetch(`${folder}/${kind}.webp`);
      if (!answer.ok) throw new Error(`${kind}: ${answer.status}`);
      const clear: ImageBitmapOptions = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' };
      const cell = atlas.add(await createImageBitmap(await answer.blob(), clear));
      if (!cell) throw new Error('There is no room for the animals');
      const at = (k: number): Picture => ({
        cell: { layer: cell.layer, x: cell.x + (k % d.ways) * d.w, y: cell.y + Math.floor(k / d.ways) * d.h, w: d.w, h: d.h },
        x: d.x,
        y: d.y,
        ppu: d.ppu,
      });
      all.set(
        kind,
        Array.from({ length: d.ways * d.rows }, (_, k) => at(k)),
      );
    }),
  );
  return (kind, row, way) => {
    const { ways } = herds[kind];
    return all.get(kind)![row * ways + (((Math.round((way / TURN) * ways) % ways) + ways) % ways)];
  };
}

export class Life {
  private readonly all: Animal[] = [];
  private readonly art: Art;
  private readonly world: World;

  /** Everybody is somewhere they can be: in the pond round `pond`, and on the lawn round `lawn`. */
  constructor(art: Art, world: World, pond: Spot, lawn: readonly Spot[]) {
    this.art = art;
    this.world = world;
    const [px, py] = pond;
    const mother = new Duck(3, [px + 0.4, py + 0.3], 1);
    this.all.push(mother, new Duck(8, [px - 0.8, py - 0.2], 0), new Duck(21, [px + 1.1, py - 0.7], 2));
    for (let k = 0; k < 4; k++) this.all.push(new Duck(30 + k, [px + 0.1 - k * 0.15, py + 0.3], 3, mother, k));
    for (let k = 0; k < 7; k++) this.all.push(new Fish(50 + k, [px + Math.cos(k) * 0.9, py + Math.sin(k) * 0.8], k % 3));
    lawn.forEach((at, k) => this.all.push(new Rabbit(70 + k, at, k % 3 === 1 ? 1 : 0)));
    const r = chance(9);
    for (let k = 0; k < 18; k++) {
      const at = world.flower(r());
      if (at) this.all.push(k < 9 ? new Flier(90 + k, at, 'butterflies', k % 4) : new Flier(90 + k, at, 'bees'));
    }
  }
  /** `dusk` is how dark it is: at night bees and butterflies sleep. */
  live(dt: number, me: Me, dusk: number): void {
    for (const a of this.awake(dusk)) a.live(dt, this.world, me);
    // no two ducks in one place
    const ducks = this.all.filter((a) => a instanceof Duck);
    for (const a of ducks)
      for (const b of ducks) {
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const far = Math.hypot(dx, dy) || 1;
        const room = a.look === 3 || b.look === 3 ? 0.24 : 0.62;
        if (a === b || far > room) continue;
        const k = ((room - far) / far) * Math.min(1, dt * 1.5);
        b.x += dx * k;
        b.y += dy * k;
      }
  }
  draw(dusk: number): Standing[] {
    return this.awake(dusk).flatMap((a) => a.draw(this.art));
  }
  private awake(dusk: number): Animal[] {
    return this.all.filter((a) => !(a instanceof Flier) || dusk < 0.6);
  }
}
