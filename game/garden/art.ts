import type { Atlas, Cell } from './atlas.ts';
// Fetches the painted pictures and remembers where they lie.

/** A picture with the spot in it that stands on the ground, measured in dots from its left and its top. */
export interface Picture {
  cell: Cell;
  night?: Cell;
  x: number;
  y: number;
  ppu: number;
  shadow?: { cell: Cell; x: number; y: number; ppu: number };
}

type Box = [x: number, y: number, w: number, h: number];
/** What the packer writes: which sheet each picture is on and where. */
export interface ThingList {
  sheets: number;
  things: Record<
    string,
    { sheet: number; day: Box; night?: Box; x: number; y: number; ppu: number; shadow?: { at: Box; x: number; y: number; ppu: number } }
  >;
}
export interface FlowerSheet {
  w: number;
  h: number;
  x: number;
  y: number;
  colors: number;
  looks: number;
  ppu: number;
  /** Something that was set up, and no flower: it has no buds. What is lit has a picture by lamplight instead. */
  built?: 'plain' | 'lit';
  /** Comes with this one: the part of it that is drawn behind whoever stands in it. */
  behind?: string;
}

export type Hears = (share: number) => void;
const RAW: ImageBitmapOptions = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
// pictures with clear edges: their colors already weighed by how solid they are, or a pale rim shows
const CLEAR: ImageBitmapOptions = { ...RAW, premultiplyAlpha: 'premultiply' };

async function blob(address: string): Promise<Blob> {
  const a = await fetch(address);
  if (!a.ok) throw new Error(`${address}: ${a.status}`);
  return a.blob();
}
export const bitmap = async (address: string, clear = false): Promise<ImageBitmap> =>
  createImageBitmap(await blob(address), clear ? CLEAR : RAW);
const cut = (from: ImageBitmapSource, [x, y, w, h]: Box): Promise<ImageBitmap> => createImageBitmap(from, x, y, w, h, CLEAR);

/** Brings in the things of a garden, sheet by sheet. */
export async function bringThings(folder: string, atlas: Atlas, hear: Hears): Promise<Map<string, Picture>> {
  const list = (await (await fetch(`${folder}/things.json`)).json()) as ThingList;
  const out = new Map<string, Picture>();
  let done = 0;
  const put = async (sheet: ImageBitmap, box: Box): Promise<Cell> => {
    const c = atlas.add(await cut(sheet, box));
    if (!c) throw new Error('The garden has more pictures than room for them');
    return c;
  };
  await Promise.all(
    Array.from({ length: list.sheets }, async (_, n) => {
      const sheet = await bitmap(`${folder}/things-${n}.webp`, true);
      for (const [name, t] of Object.entries(list.things)) {
        if (t.sheet !== n) continue;
        out.set(name, {
          x: t.x,
          y: t.y,
          ppu: t.ppu,
          cell: await put(sheet, t.day),
          night: t.night && (await put(sheet, t.night)),
          shadow: t.shadow && { ...t.shadow, cell: await put(sheet, t.shadow.at) },
        });
      }
      sheet.close();
      hear(++done / list.sheets);
    }),
  );
  return out;
}

/** The pictures of one flower in one color: for each of its looks one in bloom, and one in bud. */
export interface Bloom {
  open: Picture[];
  bud: Picture[];
}

/** Brings in flowers when they are first needed, each color by itself. Those not looked at for long may go again when others need their room. */
export class Flowers {
  private readonly got = new Map<string, Bloom>();
  private readonly asked = new Map<string, Promise<void>>();
  private readonly folder: string;
  private readonly atlas: Atlas;
  private readonly sheets: Record<string, FlowerSheet>;
  /** Hears when some had to go. */
  onGone: () => void = () => undefined;

  constructor(folder: string, atlas: Atlas, sheets: Record<string, FlowerSheet>) {
    this.folder = folder;
    this.atlas = atlas;
    this.sheets = sheets;
  }

  has(id: string): boolean {
    return id in this.sheets;
  }
  get(id: string, color: number): Bloom | undefined {
    return this.got.get(`${id} ${color}`);
  }

  bring(id: string, color: number): Promise<void> {
    const key = `${id} ${color}`;
    let p = this.asked.get(key);
    if (!p) {
      p = this.fetch(id, color, key).catch((e: unknown) => {
        this.asked.delete(key);
        throw e;
      });
      this.asked.set(key, p);
    }
    return p;
  }

  private async fetch(id: string, color: number, key: string): Promise<void> {
    const s = this.sheets[id];
    if (s.behind) await this.bring(s.behind, color);
    const whole = await blob(`${this.folder}/${s.built ? 'built' : 'flowers'}/${id}.webp`);
    const row = Math.min(color, s.colors - 1);
    const cells = await Promise.all(
      Array.from({ length: s.built === 'plain' ? s.looks : s.looks * 2 }, (_, k) => cut(whole, [k * s.w, row * s.h, s.w, s.h])),
    );
    const gone = (): void => {
      this.got.delete(key);
      this.asked.delete(key);
      this.onGone();
    };
    const made = cells.map((b): Picture => {
      const cell = this.atlas.add(b, s.built ? undefined : gone);
      if (!cell) throw new Error('There is no room for more kinds of flowers');
      return { cell, x: s.x, y: s.y, ppu: s.ppu };
    });
    if (s.built) {
      const open = s.built === 'plain' ? made : made.filter((_, k) => k % 2 === 0).map((m, k) => ({ ...m, night: made[k * 2 + 1].cell }));
      this.got.set(key, { open, bud: open });
      return;
    }
    this.got.set(key, { open: made.filter((_, k) => k % 2 === 0), bud: made.filter((_, k) => k % 2 === 1) });
  }
}
