import type { ThingList } from '../garden/art.ts';
import { tall, THANKS } from '../garden/flowers.ts';
import type { Flower } from '../garden/flowers.ts';
import type { Drawn, Herd, Made } from './list.ts';
import type { Built } from '../garden/built.ts';
// What is painted for the garden and has no model yet: its pictures lie on a lawn, as large as they were painted.
const GARDEN = 'art/home-garden';
/** What is in the flower book has a portrait, which does for its small picture too. */
export const portrait = (made: Made): string | null => (
  made.as === 'flower' ? `${GARDEN}/book/${made.flower.id}.webp` : made.as === 'built' ? `${GARDEN}/built/${made.built.id}.book.webp` : null);

const figure = (words: string, ...pictures: HTMLElement[]): HTMLElement => {
  const f = document.createElement('figure'), c = document.createElement('figcaption');
  c.textContent = words;
  f.append(...pictures, c);
  return f;
};
async function image(src: string, alt: string): Promise<HTMLImageElement> {
  const i = Object.assign(new Image(), { src, alt });
  await i.decode();
  return i;
}

async function flower(f: Flower): Promise<HTMLElement[]> {
  const [whole, all] = await Promise.all([image(portrait({ as: 'flower', flower: f })!, `${f.name}, painted for the flower book`),
    image(`${GARDEN}/flowers/${f.id}.webp`, `${f.name}, in every color`)]);
  const thanks = document.createElement('p'), colors = f.sheet[4];
  thanks.textContent = THANKS;
  return [figure(`${f.latin}. Grows wild in ${f.native}, ${tall(f.height)} tall.`, whole),
    figure(`In the garden, open and in bud${colors > 1 ? `, in its ${colors} colors` : ''}`, all), thanks];
}

type Sheets = [ThingList, HTMLImageElement[]];
const sheets = new Map<string, Promise<Sheets>>();
async function bring(on: string): Promise<Sheets> {
  const r = await fetch(`${GARDEN}/${on}/things.json`);
  if (!r.ok) throw new Error(`The list of ${on} did not come`);
  const list = await r.json() as ThingList;
  return [list, await Promise.all(Array.from({ length: list.sheets }, (_, n) => image(`${GARDEN}/${on}/things-${n}.webp`, '')))];
}
async function thing(name: string, on: string): Promise<HTMLElement[]> {
  const asked = sheets.get(on) ?? bring(on);
  sheets.set(on, asked);
  const [list, all] = await asked.catch((e: unknown) => { sheets.delete(on); throw e; }), t = list.things[name];
  return ([['By day', t.day], ['By lamplight', t.night]] as const).flatMap(([words, at]) => {
    if (!at) return [];
    const [x, y, w, h] = at, c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    c.getContext('2d')!.drawImage(all[t.sheet], x, y, w, h, 0, 0, w, h);
    return [figure(t.night ? words : 'As it stands there', c)];
  });
}

/** What can be set up: its portrait, and then every way it can be turned, or every one there is if it has no front. */
async function built(b: Built): Promise<HTMLElement[]> {
  const first = figure('As it is in the book', await image(portrait({ as: 'built', built: b })!, b.name));
  const all = await image(`${GARDEN}/built/${b.id}.webp`, ''), [w, h] = b.sheet, across = Math.round(all.naturalWidth / w);
  const cells = b.ways > 1 ? Array.from({ length: Math.min(8, b.ways) }, (_, k) => [0, k * b.ways / Math.min(8, b.ways)]) : Array.from({ length: across }, (_, k) => [k, 0]);
  if (cells.length < 2) return [first];
  const box = document.createElement('div');
  box.className = 'ways';
  box.append(...cells.map(([x, y]) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    c.getContext('2d')!.drawImage(all, x * w, y * h, w, h, 0, 0, w, h);
    return c;
  }));
  return [first, figure(b.ways > 1 ? 'Turned round' : b.lamp ? 'By day, and lit' : 'No two alike', box)];
}

const TICK = 170, LARGER = 1.5;
/** Animals go round on the spot, so that they are seen from every side. They rest while `calm` says so, and stop when they are taken away. */
async function herd({ kind, coats, beats }: Herd, calm: () => boolean): Promise<HTMLElement[]> {
  const r = await fetch(`${GARDEN}/life/life.json`);
  if (!r.ok) throw new Error('The list of animals did not come');
  const { w, h, ways, rows } = (await r.json() as Record<string, { w: number; h: number; ways: number; rows: number }>)[kind];
  const all = await image(`${GARDEN}/life/${kind}.webp`, ''), poses = rows / coats.length;
  const each = coats.map(() => Object.assign(document.createElement('canvas'), { width: w * LARGER, height: h * LARGER }));
  const draw = (t: number): void => each.forEach((c, k) => {
    // wings go up and down; a duck or rabbit goes once round before it does something else
    const there = Math.max(1, 2 * poses - 2), pose = beats ? Math.min(t % there, there - t % there) : Math.floor(t / ways) % poses;
    const way = (Math.floor(beats ? t / 3 : t) + k * 3 + Math.floor(ways * .9)) % ways, g = c.getContext('2d')!;
    g.clearRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(all, way * w, (k * poses + pose) * h, w, h, 0, 0, c.width, c.height);
  });
  draw(0);
  let t = 0, seen = false;
  const timer = setInterval(() => {
    if (!each[0].isConnected) { if (seen) clearInterval(timer); return; }
    seen = true;
    if (!calm()) draw(++t);
  }, TICK);
  return each.map((c, k) => figure(coats[k], c));
}

export function pictures(made: Drawn, calm: () => boolean): Promise<HTMLElement[]> {
  switch (made.as) {
    case 'flower': return flower(made.flower);
    case 'thing': return thing(made.thing, made.on);
    case 'built': return built(made.built);
    case 'herd': return herd(made, calm);
  }
}
