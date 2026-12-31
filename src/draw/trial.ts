import type { View } from './view.ts';
// Finds out on the machine itself which part of a frame takes the time: each is left out in turn, for a second or
// two, and the frames are timed. For `?trial` in the address. Nothing else can say it of a phone.
const SETTLE = 0.7; // seconds that do not count, after each change
const BEGIN = 4; // seconds before the first, while the last shapes come in
const TIMED = 1.3; // seconds

interface Part { name: string; on: (v: View) => void; off: (v: View) => void }
const without = (name: string, what: Parameters<View['without']['add']>[0]): Part => ({
  name, on: (v) => v.without.add(what), off: (v) => v.without.delete(what),
});
const PARTS: readonly Part[] = [
  { name: 'As it is', on: () => {}, off: () => {} },
  without('No grass', 'grass'),
  without('No things', 'things'),
  without('Shadows not redrawn', 'shadows'),
  without('No reflection', 'water'),
  { name: 'No finish', on: (v) => { v.painter.bare = true; }, off: (v) => { v.painter.bare = false; } },
  { name: 'Edges as on a Mac', on: (v) => { v.painter.whole = true; }, off: (v) => { v.painter.whole = false; } },
  { name: 'Quarter of the dots', on: () => {}, off: () => {} },
  { name: 'Nothing drawn', on: () => {}, off: () => {} },
];

export class Trial {
  private k = 0;
  private gone = SETTLE - BEGIN;
  private frames = 0;
  private work = 0;
  private readonly view: View;
  private readonly tell: (text: string) => void;
  private readonly found: string[] = [];

  constructor(view: View, tell: (text: string) => void) {
    [this.view, this.tell] = [view, tell];
    tell('Measuring, about 20 seconds…');
  }
  get done(): boolean {
    return this.k >= PARTS.length;
  }
  get draws(): boolean {
    return PARTS[this.k]?.name !== 'Nothing drawn';
  }
  /** by how much the picture is smaller each way */
  get less(): number {
    return PARTS[this.k]?.name === 'Quarter of the dots' ? 0.5 : 1;
  }

  /** After each frame: how long since the last one, and how much of it was ours to work out, in seconds. */
  learn(gone: number, work: number): void {
    if (this.done) return;
    this.gone += gone;
    if (this.gone < SETTLE) return;
    this.frames++;
    this.work += work;
    if (this.gone < SETTLE + TIMED) return;
    const ms = (seconds: number): string => ((1000 * seconds) / this.frames).toFixed(1);
    this.found.push(`${PARTS[this.k].name}: ${ms(this.gone - SETTLE)} ms, work ${ms(this.work)}`);
    PARTS[this.k].off(this.view);
    this.k++;
    PARTS[this.k]?.on(this.view);
    [this.gone, this.frames, this.work] = [0, 0, 0];
    this.tell([...this.found, this.done ? 'Done. Please send a picture of this.' : `${this.found.length} of ${PARTS.length}…`].join('\n'));
  }
}
