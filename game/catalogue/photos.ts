import readme from '../../references/README.md?raw';
import { credits, likenessOf } from './likeness.ts';
// The real thing beside ours: photographs to compare with, what to look at, and whose they are. Fetched when they are first asked for.
const urls = import.meta.glob<string>('../../references/**/*.jpg', { query: '?url', import: 'default', eager: true });
const known = credits(readme);

const link = (href: string, ...inside: (Node | string)[]): HTMLAnchorElement => {
  const a = Object.assign(document.createElement('a'), { href, target: '_blank', rel: 'noopener' });
  a.append(...inside);
  return a;
};
export const photographs = (id: string): HTMLElement[] => likenessOf(id).map((name) => {
  const { what, by, licence, page } = known.get(name)!, url = urls[`../../references/${name}.jpg`];
  const f = document.createElement('figure'), words = document.createElement('figcaption'), small = document.createElement('small');
  f.className = 'photo';
  small.append(`Photograph: ${by}, ${licence}. `, link(page, 'Source'));
  words.append(`${what}.`, small);
  f.append(link(url, Object.assign(new Image(), { src: url, alt: what })), words);
  return f;
});
