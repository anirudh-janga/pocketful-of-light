import { artOf, makeReaders, open_, part } from '../camera/readers.js';
import type { Model } from '../camera/readers.js';
import { drop, reach } from './chip.ts';
import type { Box, V3 } from './look.ts';
import type { Item, Look } from './list.ts';
import { rails } from './rails.ts';
// Fetches what an entry names from the art store and makes it ready to be drawn.
type GL = WebGL2RenderingContext;
export type Kind = 'solid' | 'fine' | 'train' | 'tree' | 'flora';

/** One model where it stands. Turning: `roll` about the axle that lies across the rails, `yaw` about the upright. */
export interface Piece {
  kind: Kind;
  model: Model;
  skins: readonly WebGLTexture[];
  at: V3;
  /** Which way the axle lies, where it is not across the rails: 0 is along x. */
  axle?: 0;
  /** Whole numbers to a unit. */
  scale: number;
  yaw: number;
  roll: number;
  /** -1 where the other side of a wheel or rod is shown. */
  turn: number;
  mirror: number;
  glass?: true;
  pale?: boolean;
  /** Moves it along, by how far the train has rolled. */
  go?: (rolled: number) => Partial<Pick<Piece, 'at' | 'roll'>>;
}
export interface Thing { pieces: Piece[]; box: Box; triangles: number; bytes: number; track: boolean; drop(): void }

export interface Lists {
  solid: {
    cars: Record<string, [string, number, number]>; trees: Record<string, [string, number, number][]>; flora: Record<string, [string, number, number][]>;
  };
  fine: Record<string, { at: V3; f?: string; day?: string; night?: string; body: [number, number]; glass: [number, number]; like?: string }>;
  train: { cars: Record<string, Car>; models: Record<string, { f: string; p: [string, number, number][] }> };
}
interface Car { at: number; wheels: { model: string; x: number; y: number; z: number; r: number }[]; rods?: object }

const LIST = { solid: 'solid/index.json', fine: 'fine/index.json', train: 'train/train.json' } as const;
const lists = new Map<string, Promise<unknown>>();
export function list<K extends keyof Lists>(name: K): Promise<Lists[K]> {
  if (!lists.has(name)) {
    const asked = fetch(artOf(LIST[name])).then((r) => { if (!r.ok) throw new Error(`${LIST[name]} did not come`); return r.json() as unknown; });
    asked.catch(() => lists.delete(name));
    lists.set(name, asked);
  }
  return lists.get(name) as Promise<Lists[K]>;
}

const still = { at: [0, 0, 0] as V3, yaw: 0, roll: 0, turn: 1, mirror: 1, skins: [] };
const picture = (bytes: BlobPart, type: string): Promise<ImageBitmap> => (
  createImageBitmap(new Blob([bytes], { type }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));

export function makePieces(gl: GL): (item: Item, look: Look | undefined) => Promise<Thing> {
  const read = makeReaders(gl);

  /** Counts what an entry fetches, and remembers what to give back. */
  function tally() {
    const pictures: WebGLTexture[] = [], models: Model[] = [];
    let bytes = 0;
    return {
      get bytes() { return bytes; },
      async raw(file: string, dir: string): Promise<ArrayBuffer> { const b = await part(file, dir); bytes += b.byteLength; return b; },
      async skin(file: string, dir: string, unit: number): Promise<WebGLTexture> {
        const t = read.pictureOf(await picture(await this.raw(file, dir), 'image/webp'), unit, true);
        pictures.push(t);
        return t;
      },
      own(m: Model): Model { models.push(m); return m; },
      drop(): void { pictures.forEach((t) => gl.deleteTexture(t)); models.forEach((m) => drop(gl, m)); },
    };
  }
  type Tally = ReturnType<typeof tally>;

  async function house(model: string, t: Tally): Promise<Piece[]> {
    const h = (await list('fine'))[model];
    const [raw, ...skins] = await Promise.all([
      t.raw(h.f ?? `${model}.bin`, 'fine/').then(open_),
      t.skin(h.day ?? `${model}.day.webp`, 'fine/', 18), t.skin(h.night ?? `${model}.night.webp`, 'fine/', 19),
    ]);
    const body = t.own(read.homeOf(raw, 0, ...h.body)), glass = t.own(read.homeOf(raw, h.body[0] * 18 + h.body[1] * 4, ...h.glass));
    const base = { ...still, kind: 'fine' as const, scale: 4096, skins };
    return [{ ...base, model: body }, { ...base, model: glass, glass: true }];
  }
  /** A water wheel turns about its axle, as fast as in the village; alone, it hangs just clear of the grass. */
  async function milled(model: string, name: string, t: Tally): Promise<Piece[]> {
    const all = await list('fine'), [home, hub] = [all[model].at, all[name].at], alone = model === name;
    const wheel = (await house(name, t)).map((p): Piece => ({
      ...p, axle: 0, at: alone ? [0, 0, hub[2]] : [hub[0] - home[0], hub[1] - home[1], hub[2] - home[2]], go: (rolled) => ({ roll: rolled * .51 }),
    }));
    return alone ? wheel : [...await house(model, t), ...wheel];
  }
  async function solid(file: readonly [string, number, number], t: Tally): Promise<Piece[]> {
    const model = t.own(read.solidOf(await open_(await t.raw(file[0], 'solid/')), file[1], file[2]));
    return [{ ...still, kind: 'solid', scale: 1024, model }];
  }
  async function plant(name: string, t: Tally): Promise<Piece[]> {
    const [file, nv, ni] = (await list('solid')).trees[name][0];
    const model = t.own(read.solidOf(await open_(await t.raw(file, 'solid/')), nv, ni, true));
    return [{ ...still, kind: 'tree', scale: 1024, model, pale: name.startsWith('bush') }];
  }
  async function tree(name: string, t: Tally): Promise<Piece[]> {
    const [file, nv, ni] = (await list('solid')).flora[name][0];
    const [model, ...others] = read.floraOf(await open_(await t.raw(file, 'solid/')), nv, ni);
    others.forEach((m) => drop(gl, m, model));
    return [{ ...still, kind: 'flora', scale: 4096, model: t.own(model), pale: name === 'birch' }];
  }

  /** The parts of one model of the train, by name: body, glass, inside. */
  async function wagon(name: string, t: Tally) {
    const { f, p } = (await list('train')).models[name];
    const [raw, ...skins] = await Promise.all([
      t.raw(f, 'train/').then(open_), ...['day', 'night', 'shine'].map((q, k) => t.skin(`${name}.${q}.webp`, 'train/', 18 + k))]);
    let at = 0;
    return p.map(([what, nv, ni]): Piece => {
      const model = t.own(read.carOf(raw, at, nv, ni));
      at += nv * 13 + ni * 4;
      return { ...still, kind: 'train', scale: 4096, model, skins, ...(what === 'glass' && { glass: true as const }) };
    });
  }
  /** Wheels turn by how far they have rolled; the far side stands a quarter turn on. */
  const wheel = (one: Piece, { x, y, z, r }: Car['wheels'][number], off: number): Piece => {
    const side = y > 0, quarter = side ? -Math.PI / 2 : 0;
    return { ...one, at: [off + x, y, z], turn: side ? -1 : 1, roll: quarter, go: (rolled) => ({ roll: quarter - rolled / r }) };
  };
  function rods([rod, main, cross]: Piece[], off: number): Piece[] {
    return [1, -1].flatMap((q) => {
      const where = (rolled: number) => {
        const a = -rolled / .33 + (q > 0 ? 0 : Math.PI / 2), x = .16 + .158 * Math.cos(a), z = .53 + .158 * Math.sin(a);
        return { x, z, head: x + Math.sqrt(.98 ** 2 - (z - .56) ** 2) };
      };
      const go: Required<Piece>['go'][] = [
        (r) => { const { x, z } = where(r); return { at: [off + x, -q * .52, z] }; },
        (r) => { const { x, z } = where(r); return { at: [off + x, -q * .572, z], roll: Math.asin((.56 - z) / .98) }; },
        (r) => ({ at: [off + where(r).head, -q * .625, .56] }),
      ];
      return [rod, main, cross].map((p, k) => ({ ...p, mirror: q, go: go[k], ...go[k](0) }));
    });
  }
  async function train(cars: readonly string[], t: Tally): Promise<Piece[]> {
    const all = (await list('train')).cars, wheels = [...new Set(cars.flatMap((c) => all[c].wheels.map((w) => w.model)))];
    const parts = cars.some((c) => all[c].rods) ? ['rod', 'mainrod', 'crosshead'] : [];
    const names = [...cars, ...wheels, ...parts];
    const made = new Map((await Promise.all(names.map((n) => wagon(n, t)))).map((p, k) => [names[k], p]));
    const ends = cars.map((c) => all[c].at), mid = (Math.min(...ends) + Math.max(...ends)) / 2;
    return cars.flatMap((c) => {
      const off = all[c].at - mid;
      return [
        ...made.get(c)!.map((p): Piece => ({ ...p, at: [off, 0, 0] })),
        ...all[c].wheels.map((w) => wheel(made.get(w.model)![0], w, off)),
        ...(all[c].rods ? rods(parts.map((n) => made.get(n)![0]), off) : []),
      ];
    });
  }

  async function pieces({ made }: Item, look: Look | undefined, t: Tally): Promise<Piece[]> {
    switch (made.as) {
      case 'house': return made.wheel ? milled(made.model, made.wheel, t) : house(made.model, t);
      case 'animal': return solid((await list('solid')).cars[look!.model!], t);
      case 'plant': return plant(made.model, t);
      case 'tree': return tree(made.model, t);
      case 'wheel': return (await wagon(made.model, t)).map((p): Piece => ({ ...p, at: [0, 0, .335] }));
      case 'train': return [...await train(made.cars, t), { ...still, kind: 'solid', scale: 1024, model: t.own(rails(gl)) }];
      default: return []; // drawn by others, without a model
    }
  }

  return async (item, look) => {
    const t = tally();
    try {
      const all = await pieces(item, look, t), track = item.made.as === 'train';
      const shown = track ? all.slice(0, -1) : all, known = new Map<Model, Box>();
      const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];
      for (const p of shown) {
        if (!known.has(p.model)) known.set(p.model, reach(gl, p.model, p.scale));
        const b = known.get(p.model)!, rolls = p.go && p.roll !== undefined && p.at[2] > .1;
        for (let k = 0; k < 3; k++) {
          const wide = rolls && k !== (p.axle ?? 1) ? Math.max(...[1, 2].flatMap((n) => [b.high[n], -b.low[n]]), ...(p.axle === 0 ? [] : [b.high[0], -b.low[0]])) : 0;
          low[k] = Math.min(low[k], p.at[k] + (rolls ? -wide : b.low[k]));
          high[k] = Math.max(high[k], p.at[k] + (rolls ? wide : b.high[k]));
        }
      }
      const box: Box = { low: low as unknown as V3, high: high as unknown as V3 };
      const triangles = shown.reduce((n, p) => n + p.model.ni / 3, 0);
      return { pieces: all, box, triangles, bytes: t.bytes, track, drop: () => t.drop() };
    } catch (e) {
      t.drop();
      throw e;
    }
  };
}
