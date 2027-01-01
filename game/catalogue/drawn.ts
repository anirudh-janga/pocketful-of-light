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
export const pictures = (made: Drawn): Promise<HTMLElement[]> => (made.as === 'flower' ? flower(made.flower) : thing(made.thing, made.on));
