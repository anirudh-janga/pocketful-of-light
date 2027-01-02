import type { Atlas } from './atlas.ts';
import type { Picture } from './art.ts';
import { Duck, Fish, Rabbit } from './animals.ts';
import type { Animal, Art, Me, World } from './animals.ts';
import { Dragonfly, Firefly, Flier, Hummingbird, Songbird } from './fliers.ts';
import { chance } from './geo.ts';
import type { Spot } from './geo.ts';
import type { Standing } from './pictures.ts';
// The animals of the garden: a duck family and goldfish in the pond, rabbits on the lawn, and whatever flies.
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
    for (let k = 0; k < 4; k++) this.all.push(new Duck(30 + k, [px + 0.1 - k * 0.15, py + 0.3], k === 2 ? 4 : 3, mother, k));
    for (let k = 0; k < 7; k++) this.all.push(new Fish(50 + k, [px + Math.cos(k) * 0.9, py + Math.sin(k) * 0.8], k % 4));
    lawn.forEach((at, k) => {
      this.all.push(new Rabbit(70 + k, at, k % 3 === 1 ? 1 : 0));
      if (k % 2 === 0) this.all.push(new Rabbit(80 + k, [at[0] + 0.5, at[1] - 0.4], k % 3 === 1 ? 1 : 0, 0.62));
    });
    const r = chance(9);
    const at = (): Spot | null => world.flower(r());
    const settle = (many: number, make: (k: number, spot: Spot) => Animal): void => {
      for (let k = 0; k < many; k++) {
        const spot = at();
        if (spot) this.all.push(make(k, spot));
      }
    };
    settle(5, (k, spot) => new Flier(90 + k, spot, 'butterflies', k % 4));
    settle(9, (k, spot) => new Flier(100 + k, spot, 'butterflies2', k));
    settle(6, (k, spot) => new Flier(110 + k, spot, 'bees'));
    settle(6, (k, spot) => new Flier(120 + k, spot, 'bees2', k % 2));
    settle(4, (k, spot) => new Hummingbird(130 + k, spot, k));
    for (let k = 0; k < 6; k++)
      this.all.push(new Dragonfly(140 + k, [px + Math.cos(k * 1.05) * 3.9, py + Math.sin(k * 1.05) * 3.9], k % 4));
    lawn.forEach((spot, k) => {
      for (let n = 0; n < 2; n++) this.all.push(new Songbird(150 + k * 2 + n, [spot[0] - 1 + n * 2, spot[1] + 1], (k * 2 + n) % 5));
      for (let n = 0; n < 5; n++)
        this.all.push(
          new Firefly(170 + k * 5 + n, [spot[0] + Math.cos(n * 2.4) * (1 + n * 0.5), spot[1] + Math.sin(n * 2.4) * (1 + n * 0.5)]),
        );
    });
  }
  /** `dusk` is how dark it is: at night most of what flies is asleep. */
  live(dt: number, me: Me, dusk: number): void {
    for (const a of this.awake(dusk)) a.live(dt, this.world, me);
    // no two ducks in one place
    const ducks = this.all.filter((a) => a instanceof Duck);
    for (const a of ducks)
      for (const b of ducks) {
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const far = Math.hypot(dx, dy) || 1;
        const room = a.look > 2 || b.look > 2 ? 0.24 : 0.62;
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
    return this.all.filter((a) => a.when === 'always' || (a.when === 'day' ? dusk < 0.6 : dusk > 0.45));
  }
}
