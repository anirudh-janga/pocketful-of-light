import { COLORS, FLOWERS, OTHERS, REGIONS, flowerOf, tall, THANKS } from './flowers.ts';
import type { Chapter, Flower } from './flowers.ts';
import { BUILT, asFlower } from './built.ts';
import { DUG, diggable } from './dig.ts';
import { earlier, strokesOf } from './brought.ts';
import { dot, make, pictureOf } from './make.ts';
import { mixture } from './mixes.ts';
// The flower book: an atlas of every flower that can be planted, by the part of the world it comes from and by its season.
const SETS = [...DUG.map(diggable), ...BUILT.map(asFlower)];
const plain = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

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

  private readonly bringOver: () => void;

  constructor(folder: string, pick: (f: Flower) => void, bringOver: () => void) {
    this.folder = folder;
    this.pick = pick;
    this.bringOver = bringOver;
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
      ...this.brought(),
      make('h3', { textContent: 'Where they come from' }),
      grid(REGIONS),
      make('h3', { textContent: 'When they bloom, and where they live' }),
      grid(OTHERS),
      make('p', { className: 'thanks', textContent: THANKS }),
    );
  }

  /** The way to everything that is no flower. */
  private sets(): HTMLElement {
    return this.wide(
      SETS.find((f) => f.id === 'gazebo')!,
      'To set up between the flowers',
      'Ponds, paths, fences, climbing roses, a summer house',
      () => {
        this.show('To set up', false, this.flowers(SETS));
        this.title.focus();
      },
    );
  }

  private color(c: (typeof COLORS)[number]): HTMLButtonElement {
    const e = make('button', { type: 'button', ariaLabel: c.name, title: c.name }, dot(c.paint));
    e.addEventListener('click', () => this.leaf(c));
    return e;
  }
  /** Opens the book at a chapter. */
  private leaf(c: Chapter): void {
    this.show(c.name, false, this.mixed(c), this.flowers(FLOWERS.filter((f) => c.has(f))));
    this.title.focus();
  }

  /** The whole chapter in one bed. */
  private mixed(c: Chapter): HTMLElement {
    const f = mixture(c);
    return this.wide(f, f.name, 'A mixture of these, for one tap or one line', () => {
      this.box.close();
      this.pick(f);
    });
  }
  private wide(f: Flower, name: string, words: string, act: () => void): HTMLButtonElement {
    const e = make('button', { type: 'button', className: 'sets' }, make('img', { alt: '', src: pictureOf(this.folder, f) }));
    e.append(make('b', { textContent: name }), make('small', { textContent: words }));
    e.addEventListener('click', act);
    return e;
  }
  /** The way to a garden that was planted in Sunday Garden, if this browser kept one. */
  private brought(): HTMLElement[] {
    const n = strokesOf(earlier()).length;
    if (!n) return [];
    const words = `Plant your ${n === 1 ? 'bed' : `${n} beds, paths and ponds`} from there again here. Undo takes it back.`;
    return [
      this.wide(flowerOf('foxglove')!, 'Your Sunday Garden', words, () => {
        this.box.close();
        this.bringOver();
      }),
    ];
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
          ...(f.built || f.dug
            ? [make('small', { textContent: f.dug || f.built?.long ? 'Draw a line' : 'Tap where it goes' })]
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
