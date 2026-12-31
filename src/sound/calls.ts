import { SLOT, another, carries, quiet, wait, whoAnswers, whoCalls } from './callers.ts';
import type { Caller, Calling } from './callers.ts';
import { Here } from './here.ts';
import type { Listener, Moment } from './thrush.ts';
// The animals near you, calling now and then from where they stand. Few calls and long quiet between them.
const NIGHT = 0.25; // with more stars out than this, they are asleep
const ANSWERED = 0.6; // the share of calls that get an answer
const STROKED = 0.5; // seconds after you pet one, that it is heard
const AGAIN = 9; // seconds before petting is answered once more
const FULL = 3; // no more than this many are ever waiting or calling

export class Calls {
  /** seconds until somebody calls */
  due = 8;
  /** for the check that listens: everything that was called so far, and by whom */
  readonly told: { id: string; far: number; loud: number }[] = [];
  private readonly c: AudioContext;
  private readonly out: AudioNode;
  private readonly all: () => readonly Caller[];
  private readonly open: (name: string) => Promise<AudioBuffer | null>;
  private readonly known = new Map<string, AudioBuffer | null>();
  private readonly last = new Map<string, number>();
  private readonly live = new Set<Here>();
  private waiting: { who: Calling; left: number; answered: boolean }[] = [];
  private stroked = 0;

  constructor(c: AudioContext, out: AudioNode, all: () => readonly Caller[], open: (name: string) => Promise<AudioBuffer | null>) {
    this.c = c;
    this.out = out;
    this.all = all;
    this.open = open;
  }

  /** You stroked one: it says something, or if it never does, whoever looks after it. */
  petted(it: Caller): void {
    if (this.stroked > 0) return;
    const who = it.voice ? { ...it, voice: it.voice } : whoAnswers(this.all(), it);
    if (!who) return;
    this.stroked = AGAIN;
    this.soon(who, STROKED, true);
  }

  update(you: Listener, now: Moment, dt: number): void {
    const ears = { x: you.x, y: you.high, z: you.z };
    for (const h of this.live) h.hear(you, now.inside);
    this.stroked -= dt;
    this.due -= dt;
    if (this.due <= 0) {
      this.due = quiet(Math.random());
      const who = now.stars <= NIGHT ? whoCalls(this.all(), ears, Math.random()) : null;
      if (who) this.soon(who, 0, false);
    }
    for (const w of this.waiting) w.left -= dt;
    const ready = this.waiting.filter((w) => w.left <= 0);
    this.waiting = this.waiting.filter((w) => w.left > 0);
    for (const { who, answered } of ready) this.call(who, answered, you, now.inside);
  }

  private soon(who: Calling, left: number, answered: boolean): void {
    if (this.waiting.length + this.live.size >= FULL) return;
    this.waiting.push({ who, left, answered });
    if (!this.known.has(who.voice.calls)) void this.learn(who.voice.calls);
  }

  /** Fetches a recording the first time somebody is about to call. If that fails, the next one asks again. */
  private async learn(name: string): Promise<void> {
    this.known.set(name, null);
    const b = await this.open(name);
    if (b) this.known.set(name, b);
    else this.known.delete(name);
  }

  private call(who: Calling, answered: boolean, you: Listener, inside: boolean): void {
    const { calls } = who.voice;
    const b = this.known.get(calls);
    if (!b) {
      if (b === null) this.waiting.push({ who, left: 0.2, answered }); // it is still on its way
      return;
    }
    const k = another(Math.round(b.duration / SLOT), this.last.get(calls) ?? -1, Math.random());
    this.last.set(calls, k);
    const h = new Here(this.c, this.out, who, { of: b, at: k * SLOT, long: SLOT, carries: (ears) => carries(who, ears) }, (over) => this.live.delete(over));
    this.live.add(h);
    h.hear(you, inside);
    this.told.push({ id: who.id, far: Math.hypot(who.x - you.x, who.z - you.z), loud: carries(who, { x: you.x, y: you.high, z: you.z }) });
    if (this.told.length > 20) this.told.shift();
    if (answered || Math.random() > ANSWERED) return;
    const other = whoAnswers(this.all(), who);
    if (other) this.soon(other, SLOT * 0.7 + wait(Math.random()), true);
  }
}
