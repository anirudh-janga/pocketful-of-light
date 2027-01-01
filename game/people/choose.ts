import './choose.css';
import { LONGEST, LOOKS, lookOf, tidy } from './travelers.ts';
import type { Choice, Look } from './travelers.ts';
// The screen on which you choose a traveler and give a name: both stand on a dark platform, and the lantern shines on yours.
const ART = 'art/travelers/choose';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]>, ...inside: Node[]): HTMLElementTagNameMap[K] => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...inside);
  return e;
};

/** One of the two, standing. Once chosen, this one waves. */
function figure(look: Look, chosen: boolean): HTMLLabelElement {
  const input = make('input', { type: 'radio', name: 'who', value: look.id, checked: chosen, ariaLabel: look.alt });
  const still = (pose: string): HTMLImageElement => make('img', { src: `${ART}/${look.id}-${pose}.webp`, alt: '', className: pose, draggable: false });
  return make('label', {}, input, still('stand'), still('wave'));
}

/** Resolves with the choice. `now` is the one in use, or null on the very first visit. */
export function ask(now: Choice | null): Promise<Choice> {
  const first = now ?? { who: LOOKS[0].id, name: '' };
  const field = make('input', {
    type: 'text', dir: 'auto', id: 'your-name', value: first.name, placeholder: lookOf(first.who).name, maxLength: LONGEST,
    autocomplete: 'off', spellcheck: false, autocapitalize: 'words', enterKeyHint: 'done',
  });
  const both = make('div', { className: 'both', role: 'radiogroup', ariaLabel: 'Your traveler' }, ...LOOKS.map((l) => figure(l, l.id === first.who)));
  const go = make('button', { type: 'submit', textContent: now ? 'Save' : 'Step off the train' });
  const shut = make('button', { type: 'button', className: 'shut', textContent: 'Cancel', hidden: !now });
  const form = make('form', { method: 'dialog' },
    make('h1', { textContent: now ? 'Who are you today?' : 'Who steps off the train?', tabIndex: -1, autofocus: true }),
    both,
    make('div', { className: 'name' }, make('label', { htmlFor: field.id, textContent: 'Your name' }), field),
    make('div', { className: 'go' }, shut, go));
  const box = make('dialog', { className: 'choose' }, form);
  const who = (): string => new FormData(form).get('who') as string;

  // a name we lent goes with its owner, one you typed stays
  const lent = LOOKS.map((l) => l.name);
  both.addEventListener('change', () => {
    field.placeholder = lookOf(who()).name;
    if (lent.includes(field.value)) field.value = '';
  });
  // The game below also listens for keys. Escape closes the screen, but the first visit needs an answer.
  for (const type of ['keydown', 'keyup'] as const) {
    box.addEventListener(type, (e) => { e.stopPropagation(); if (e.key === 'Escape' && !now) e.preventDefault(); });
  }

  document.body.append(box);
  box.showModal();
  return new Promise((done) => {
    const answer = (c: Choice): void => { box.close(); box.remove(); done(c); };
    form.addEventListener('submit', (e) => { e.preventDefault(); answer({ who: who(), name: tidy(field.value, who()) }); });
    shut.addEventListener('click', () => answer(first));
    box.addEventListener('cancel', (e) => { e.preventDefault(); if (now) answer(now); });
  });
}
