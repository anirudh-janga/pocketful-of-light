import { ask } from './choose.ts';
import { LOOKS, read, write } from './travelers.ts';
import type { Choice } from './travelers.ts';
// Who you are in the game: which of the two travelers, and the name you gave. Every page of the game shares it.
const KEY = 'lantern-halt-traveler';
type Hears = (now: Choice) => void;

const kept = (): Choice | null => {
  try { return read(localStorage.getItem(KEY)); } catch { return null; } // storage can be turned off
};
const keep = (c: Choice): void => {
  try { localStorage.setItem(KEY, write(c)); } catch { /* then it lasts until the page is closed */ }
};

let now = kept();
let asked: Promise<Choice> | null = null;
const hearers = new Set<Hears>();

/** Opens the screen to choose and name a traveler. Only the first time must it be answered; later it can be closed. */
function choose(): Promise<Choice> {
  asked ??= ask(now).then((c) => {
    asked = null;
    now = c;
    keep(c);
    for (const hear of hearers) hear(c);
    return c;
  });
  return asked;
}

export const Traveler = {
  /** The id of the drawings. Before the first choice it is the first of the two. */
  get who(): string { return now?.who ?? LOOKS[0].id; },
  get name(): string { return now?.name ?? LOOKS[0].name; },
  /** The name for use inside a sentence: marked, so that one written from right to left leaves the rest in order. */
  get said(): string { return `\u2068${this.name}\u2069`; },
  choose,
  /** Calls back after each choice, and returns a way to stop. */
  on(hear: Hears): () => void { hearers.add(hear); return () => { hearers.delete(hear); }; },
  /** Comes true once somebody has been chosen: at once, if that was on an earlier visit. */
  ready: now ? Promise.resolve(now) : choose(),
};
