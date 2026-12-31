import { SLOT, another, carries, quiet, wait, whoAnswers, whoCalls } from './callers.ts';
import type { Caller, Calling } from './callers.ts';
import { place } from './desk.ts';
import type { Place } from './desk.ts';
import { side } from './water.ts';
import type { Listener, Moment } from './thrush.ts';
// The animals near you, calling now and then from where they stand. Few calls and long quiet between them.
const NIGHT = 0.25; // with more stars out than this, they are asleep
const ANSWERED = 0.6; // the share of calls that get an answer
const STROKED = 0.5; // seconds after you pet one, that it is heard
const AGAIN = 9; // seconds before petting is answered once more
const FULL = 3; // no more than this many are ever waiting or calling

interface Live { who: Calling; from: Place; loud: GainNode }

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
  private readonly live = new Set<Live>();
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
    for (const l of this.live) this.hear(l, you, now.inside);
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
    const { c } = this;
    const k = another(Math.round(b.duration / SLOT), this.last.get(calls) ?? -1, Math.random());
    this.last.set(calls, k);
    const [s, loud, from] = [c.createBufferSource(), c.createGain(), place(c, this.out)];
    const l: Live = { who, from, loud };
    s.buffer = b;
    s.connect(loud).connect(from.into);
    loud.gain.value = 0;
    this.live.add(l);
    this.hear(l, you, inside);
    s.onended = () => {
      from.away();
      this.live.delete(l);
    };
    s.start(0, k * SLOT, SLOT);
    this.told.push({ id: who.id, far: Math.hypot(who.x - you.x, who.z - you.z), loud: carries(who, { x: you.x, y: you.high, z: you.z }) });
    if (this.told.length > 20) this.told.shift();
    if (answered || Math.random() > ANSWERED) return;
    const other = whoAnswers(this.all(), who);
    if (other) this.soon(other, SLOT * 0.7 + wait(Math.random()), true);
  }

  private hear({ who, from, loud }: Live, { x, z, high, ahead }: Listener, inside: boolean): void {
    const far = Math.hypot(who.x - x, who.z - z) || 1;
    const { right, behind } = side({ x: (who.x - x) / far, z: (who.z - z) / far }, ahead);
    from.turn(right, behind);
    loud.gain.setTargetAtTime(carries(who, { x, y: high, z }) * (inside ? 0.7 : 1), this.c.currentTime, 0.03);
  }
}
