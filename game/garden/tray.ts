import type { Flower } from './flowers.ts';
import { dot, make, pictureOf } from './make.ts';
// What lies ready while you plant: the flower you chose, its colors, how many go in at once, and the way back.
export type Way = 'one' | 'clump' | 'move' | 'take';
const SETS: readonly [Way, string][] = [
  ['one', 'Place'],
  ['move', 'Move'],
  ['take', 'Remove'],
];
const DIGS: readonly [Way, string][] = [
  ['one', 'Dig'],
  ['take', 'Fill in'],
];
const SIZES = ['Small', 'Middling', 'Large'];
const WAYS: readonly [Way, string][] = [
  ['one', 'One'],
  ['clump', 'Clump'],
  ['move', 'Move'],
  ['take', 'Remove'],
];

const ARROW =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8.5 4.5 4 9l4.5 4.5M4.5 9H14a5.5 5.5 0 0 1 0 11h-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export interface Hears {
  book(): void;
  undo(): void;
  redo(): void;
  done(): void;
  changed(): void;
  /** Something is to be turned a little further. */
  turn(): void;
  /** Other flowers are to go into the mixture. */
  mix(f: Flower): void;
}

export class Tray {
  readonly el = make('section', { className: 'tray', hidden: true, ariaLabel: 'Planting' });
  way: Way = 'clump';
  /** Which color, or -1 for a mixture of all of them. */
  color = -1;
  flower: Flower | null = null;
  private readonly undo = make('button', { type: 'button', ariaLabel: 'Undo', title: 'Undo', innerHTML: ARROW, disabled: true });
  private readonly redo = make('button', {
    type: 'button',
    className: 'redo',
    ariaLabel: 'Do it again',
    title: 'Do it again',
    innerHTML: ARROW,
    disabled: true,
  });

  private readonly folder: string;
  private readonly hears: Hears;

  constructor(folder: string, hears: Hears) {
    this.folder = folder;
    this.hears = hears;
    this.undo.addEventListener('click', () => hears.undo());
    this.redo.addEventListener('click', () => hears.redo());
  }
  get open(): boolean {
    return !this.el.hidden;
  }
  /** Whether there is anything to take back, or to do again. */
  steps(back: boolean, on: boolean): void {
    this.undo.disabled = !back;
    this.redo.disabled = !on;
  }

  show(flower: Flower): void {
    const before = this.flower;
    this.flower = flower;
    this.color = flower.colors.length > 1 ? -1 : flower.dug ? 1 : 0;
    const set = (f: Flower | null): boolean => !!f && !!(f.built || f.dug);
    if (set(flower)) this.way = 'one';
    else if (flower.mix || set(before) || this.way === 'take' || this.way === 'move') this.way = 'clump';
    this.fill();
    this.el.hidden = false;
  }
  hide(): void {
    this.el.hidden = true;
  }

  private choice(name: string, label: string, on: boolean, act: () => void, ...inside: Node[]): HTMLLabelElement {
    const input = make('input', { type: 'radio', name, checked: on, ariaLabel: label });
    input.addEventListener('change', () => {
      act();
      this.hears.changed();
    });
    return make('label', { title: label }, input, ...inside);
  }

  private fill(): void {
    const f = this.flower!;
    const picture = make('img', { alt: '', src: pictureOf(this.folder, f) });
    const other = make('button', { type: 'button', className: 'chosen', ariaLabel: `${f.name}. Choose something else` }, picture);
    other.addEventListener('click', () => this.hears.book());
    const done = make('button', { type: 'button', className: 'done', textContent: 'Done' });
    done.addEventListener('click', () => this.hears.done());
    const mixed = make('i', { className: 'dot' });
    const part = 360 / f.colors.length;
    const slices = f.colors.map((c, k) => `${c.split('|')[0]} ${k * part}deg ${(k + 1) * part}deg`);
    mixed.style.background = `conic-gradient(${slices.join(',')})`;
    const colors = make(
      'div',
      { className: 'colors', role: 'radiogroup', ariaLabel: 'Color' },
      ...(f.colors.length > 1
        ? [
            this.choice(
              'color',
              'All colors',
              this.color < 0,
              () => {
                this.color = -1;
              },
              mixed,
            ),
          ]
        : []),
      ...f.colors.map((c, k) =>
        this.choice(
          'color',
          `Color ${k + 1}`,
          this.color === k,
          () => {
            this.color = k;
          },
          dot(c),
        ),
      ),
    );
    if (f.built) {
      const turn = make('button', { type: 'button', className: 'turn', textContent: 'Turn it', hidden: f.built.ways < 2 });
      turn.addEventListener('click', () => this.hears.turn());
      colors.replaceChildren(turn);
    }
    if (f.again) {
      const other = make('button', { type: 'button', className: 'turn', textContent: 'Mix again' });
      other.addEventListener('click', () => this.hears.mix(f.again!()));
      colors.replaceChildren(make('span', { className: 'dots' }, ...f.colors.map(dot)), other);
    }
    if (f.dug) {
      const sizes = f.dug.sizes.map((_, k) => {
        const disc = make('i', { className: `dot ${f.id}` });
        disc.style.scale = String(0.45 + k * 0.28);
        return this.choice(
          'color',
          SIZES[k],
          this.color === k,
          () => {
            this.color = k;
          },
          disc,
        );
      });
      colors.ariaLabel = 'How large';
      colors.replaceChildren(...sizes);
    }
    const ways = make(
      'div',
      { className: 'ways', role: 'radiogroup', ariaLabel: 'How to plant' },
      ...(f.dug ? DIGS : f.built ? SETS : WAYS).map(([way, label]) =>
        this.choice(
          'way',
          label,
          this.way === way,
          () => {
            this.way = way;
          },
          make('span', { textContent: label }),
        ),
      ),
    );
    this.el.replaceChildren(
      other,
      make('div', { className: 'about' }, make('b', { textContent: f.name }), colors),
      done,
      ways,
      make('div', { className: 'steps' }, this.undo, this.redo),
    );
  }
}
