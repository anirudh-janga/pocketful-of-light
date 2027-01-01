import type { ThingList } from '../garden/art.ts';
import { tall, THANKS } from '../garden/flowers.ts';
import type { Flower } from '../garden/flowers.ts';
import type { Drawn } from './list.ts';
// What is painted for the garden and has no model yet: its pictures lie on a lawn, as large as they were painted.
const GARDEN = 'art/home-garden';
/** The small picture in the list, where a flower's portrait does for it. */
export const portrait = (id: string): string => `${GARDEN}/book/${id}.webp`;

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
  const [whole, all] = await Promise.all([image(portrait(f.id), `${f.name}, painted for the flower book`),
    image(`${GARDEN}/flowers/${f.id}.webp`, `${f.name}, in every color`)]);
  const thanks = document.createElement('p'), colors = f.sheet[4];
  thanks.textContent = THANKS;
  return [figure(`${f.latin}. Grows wild in ${f.native}, ${tall(f.height)} tall.`, whole),
    figure(`In the garden, open and in bud${colors > 1 ? `, in its ${colors} colors` : ''}`, all), thanks];
}

let sheets: Promise<[ThingList, HTMLImageElement[]]> | undefined;
async function things(): Promise<[ThingList, HTMLImageElement[]]> {
  const r = await fetch(`${GARDEN}/things/things.json`);
  if (!r.ok) throw new Error('The list of the garden did not come');
  const list = await r.json() as ThingList;
  return [list, await Promise.all(Array.from({ length: list.sheets }, (_, n) => image(`${GARDEN}/things/things-${n}.webp`, '')))];
}
async function thing(name: string): Promise<HTMLElement[]> {
  sheets ??= things();
  const [list, all] = await sheets.catch((e: unknown) => { sheets = undefined; throw e; }), t = list.things[name];
  return ([['By day', t.day], ['By lamplight', t.night]] as const).flatMap(([words, at]) => {
    if (!at) return [];
    const [x, y, w, h] = at, c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    c.getContext('2d')!.drawImage(all[t.sheet], x, y, w, h, 0, 0, w, h);
    return [figure(t.night ? words : 'As it stands in the garden', c)];
  });
}
export const pictures = (made: Drawn): Promise<HTMLElement[]> => (made.as === 'flower' ? flower(made.flower) : thing(made.thing));
