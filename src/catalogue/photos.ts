import readme from '../../references/README.md?raw';
import { credits, likenessOf } from './likeness.ts';
// The real thing, beside ours: photographs to compare with, what to look at, and whose they are.
const urls = import.meta.glob<string>('../../references/**/*.jpg', { query: '?url', import: 'default', eager: true });
const known = credits(readme);

function make<K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]>, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(tag), more);
  e.append(...inside);
  return e;
}
function card(name: string): HTMLElement {
  const { what, by, licence, page } = known.get(name)!;
  const url = urls[`../../references/${name}.jpg`];
  const away = { target: '_blank', rel: 'noopener' };
  return make('figure', {},
    make('a', { href: url, title: 'Open it by itself', ...away }, make('img', { src: url, alt: what })),
    make('figcaption', {}, make('span', {}, what), make('small', {}, `${by}, ${licence}. `, make('a', { href: page, ...away }, 'Source'))));
}
let shown = '';
/** Puts the photographs of a thing in the pane, and says how many there are. */
export function showPhotos(pane: HTMLElement, id: string, look: number): number {
  const names = likenessOf(id, look);
  if (names.join() !== shown) {
    shown = names.join();
    pane.replaceChildren(...names.map(card));
    pane.scrollTo(0, 0);
  }
  return names.length;
}
