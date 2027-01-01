import { COLORS, FLOWERS, OTHERS, REGIONS } from './flowers.ts';
import type { Chapter, Flower } from './flowers.ts';
import { BUILT, asFlower } from './built.ts';
import { dot, make, pictureOf } from './make.ts';
// The flower book: an atlas of every flower that can be planted, by the part of the world it comes from and by its season.
// Petals in the pictures come from their photographs, and CC BY asks that they are named. All of them: studio/flowers/draw/CREDITS.md.
const THANKS =
  'Some petals come from photographs by Gianni Del Bufalo, Hibiki Katayama, Sandy Wolkenberg, udcmrk and greenjay6 on iNaturalist (CC BY 4.0), cut out and repainted.';
const SETS = BUILT.map(asFlower);
const plain = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const tall = ([a, b]: readonly number[]): string => {
  const cm = (m: number): number => Math.round(m * 100);
  return b < 1 ? `${cm(a)} to ${cm(b)} cm` : `${a.toFixed(1)} to ${b.toFixed(1)} m`;
};

export class Book {
  private readonly box: HTMLDialogElement;
  private readonly title = make('h2', { tabIndex: -1, autofocus: true });
  private readonly back = make('button', { type: 'button', className: 'back', ariaLabel: 'Back to the contents', textContent: '‹' });
  private readonly find = make('input', {
    type: 'search',
    placeholder: 'Find a flower',
    ariaLabel: 'Find a flower',
    autocomplete: 'off',
    spellcheck: false,
  });
  private readonly page = make('div', { className: 'page' });

  private readonly folder: string;
  private readonly pick: (f: Flower) => void;

  constructor(folder: string, pick: (f: Flower) => void) {
    this.folder = folder;
    this.pick = pick;
    const shut = make('button', { type: 'button', textContent: 'Close' });
    this.box = make(
      'dialog',
      { className: 'flowers', ariaLabel: 'The flower book' },
      make('div', { className: 'top' }, this.back, this.title, shut),
      this.find,
      this.page,
    );
    shut.addEventListener('click', () => this.box.close());
    this.back.addEventListener('click', () => this.contents());
    this.box.addEventListener('click', (e) => {
      if (e.target === this.box) this.box.close();
    });
    for (const type of ['keydown', 'keyup'] as const) this.box.addEventListener(type, (e) => e.stopPropagation());
    this.find.addEventListener('input', () => this.search());
    document.body.append(this.box);
  }

  open(): void {
    if (!this.page.childElementCount) this.contents();
    this.box.showModal();
  }

  private show(title: string, home: boolean, ...inside: Node[]): void {
    this.title.textContent = title;
    this.back.hidden = home;
    this.page.replaceChildren(...inside);
    this.page.scrollTop = 0;
  }

  private contents(): void {
    this.find.value = '';
    const grid = (all: readonly Chapter[]): HTMLElement =>
      make('div', { className: 'grid chapters' }, ...all.map((c) => this.chapter(c)).filter((e) => e !== null));
    this.show(
      'The flower book',
      true,
      make('h3', { textContent: 'By color' }),
      make('div', { className: 'bycolor' }, ...COLORS.map((c) => this.color(c))),
      this.sets(),
      make('h3', { textContent: 'Where they come from' }),
      grid(REGIONS),
      make('h3', { textContent: 'When they bloom, and where they live' }),
      grid(OTHERS),
      make('p', { className: 'thanks', textContent: THANKS }),
    );
  }

  /** The way to everything that is no flower. */
  private sets(): HTMLElement {
    const house = SETS.find((f) => f.id === 'gazebo')!;
    const e = make('button', { type: 'button', className: 'sets' }, make('img', { alt: '', src: pictureOf(this.folder, house) }));
    e.append(
      make('b', { textContent: 'To set up between the flowers' }),
      make('small', { textContent: 'Fences, hedges, benches, a summer house' }),
    );
    e.addEventListener('click', () => {
      this.show('To set up', false, this.flowers(SETS));
      this.title.focus();
    });
    return e;
  }

  private color(c: (typeof COLORS)[number]): HTMLButtonElement {
    const e = make('button', { type: 'button', ariaLabel: c.name, title: c.name }, dot(c.paint));
    e.addEventListener('click', () => this.leaf(c));
    return e;
  }
  /** Opens the book at a chapter. */
  private leaf(c: Chapter): void {
    this.show(c.name, false, this.flowers(FLOWERS.filter((f) => c.has(f))));
    this.title.focus();
  }

  private chapter(c: Chapter): HTMLElement | null {
    const all = FLOWERS.filter((f) => c.has(f));
    if (!all.length) return null;
    const e = this.card(
      all.find((f) => f.id === c.emblem) ?? all[0],
      c.name,
      make('small', { textContent: `${all.length} flower${all.length > 1 ? 's' : ''}` }),
    );
    e.addEventListener('click', () => this.leaf(c));
    return e;
  }

  private card(picture: Flower, name: string, ...more: Node[]): HTMLButtonElement {
    const image = make('img', { alt: '', width: 240, height: 320, loading: 'lazy', decoding: 'async' });
    image.src = pictureOf(this.folder, picture);
    return make('button', { type: 'button' }, image, make('b', { textContent: name }), ...more);
  }

  private flowers(all: readonly Flower[]): HTMLElement {
    const sorted = [...all].sort((a, b) => a.name.localeCompare(b.name));
    return make(
      'div',
      { className: 'grid' },
      ...sorted.map((f) => {
        const e = this.card(
          f,
          f.name,
          ...(f.built
            ? [make('small', { textContent: f.built.long ? 'Draw a line' : 'Tap where it goes' })]
            : [
                make('i', { className: 'latin', textContent: f.latin }),
                make('small', { textContent: `${f.native}, ${tall(f.height)}` }),
                make('span', { className: 'dots' }, ...f.colors.map(dot)),
              ]),
        );
        e.addEventListener('click', () => {
          this.box.close();
          this.pick(f);
        });
        return e;
      }),
    );
  }

  private search(): void {
    const words = plain(this.find.value.trim());
    if (!words) {
      this.contents();
      return;
    }
    const colors = COLORS.filter((c) => words.split(' ').includes(c.id));
    const rest = words
      .split(' ')
      .filter((w) => !COLORS.some((c) => c.id === w))
      .join(' ');
    const named = (f: Flower, w: string): boolean => plain(`${f.name} ${f.latin} ${f.native}`).includes(w);
    const all = [...FLOWERS, ...SETS].filter(
      (f) => named(f, words) || (colors.length > 0 && colors.every((c) => c.has(f)) && named(f, rest)),
    );
    this.show(
      'Found',
      false,
      all.length ? this.flowers(all) : make('p', { textContent: 'No flower goes by that name. Try another word, such as rose.' }),
    );
  }
}
