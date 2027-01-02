import type { Flower } from './flowers.ts';
/** An element of the page with its properties and what is inside it. */
export const make = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]>,
  ...inside: (Node | string)[]
): HTMLElementTagNameMap[K] => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...inside);
  return e;
};
/** A dot in a flower's color, or in both of its colors. */
export const dot = (color: string): HTMLElement => {
  const [a, b = a] = color.split('|');
  const e = make('i', { className: 'dot' });
  e.style.background = `radial-gradient(circle at 50% 50%, ${b} 0 32%, ${a} 36%)`;
  return e;
};
/** Where the portrait of a flower is, or of something to set up. */
export const pictureOf = (folder: string, f: Flower): string =>
  f.mix ? pictureOf(folder, f.mix[0].flower) : f.built || f.dug ? `${folder}/built/${f.id}.book.webp` : `${folder}/book/${f.id}.webp`;
