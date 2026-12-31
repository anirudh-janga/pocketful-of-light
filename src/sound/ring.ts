import { tolls } from './callers.ts';
import type { Caller } from './callers.ts';
import { Here } from './here.ts';
import type { Listener } from './thrush.ts';
// Bells that you ring by hand. A stroke is heard at the moment the clapper is seen to strike, so the recording is fetched as you come near.
const LOOK = 1; // seconds between one look for a bell close by and the next
const NEAR = 40; // units: its recording is fetched from here on

interface Stroke { it: Caller; left: number; hard: number }

export class Ring {
  /** for the check that listens: how hard each stroke so far was */
  readonly told: number[] = [];
  private readonly c: AudioContext;
  private readonly out: AudioNode;
  private readonly all: () => readonly Caller[];
  private readonly open: (name: string) => Promise<AudioBuffer | null>;
  private readonly known = new Map<string, AudioBuffer | null>();
  private readonly live = new Set<Here>();
  private coming: Stroke[] = [];
  private since = LOOK;

  constructor(c: AudioContext, out: AudioNode, all: () => readonly Caller[], open: (name: string) => Promise<AudioBuffer | null>) {
    [this.c, this.out, this.all, this.open] = [c, out, all, open];
  }

  /** You pulled the rope. What was still to come of the pull before is dropped, as the bell swings anew. */
  pulled(it: Caller): void {
    this.coming = (it.voice?.rung ?? []).map(([left, hard]) => ({ it, left, hard }));
  }

  update(you: Listener, inside: boolean, dt: number): void {
    this.since += dt;
    if (this.since > LOOK) {
      this.since = 0;
      for (const { voice, x, z } of this.all()) {
        if (voice?.rung && !this.known.has(voice.calls) && Math.hypot(x - you.x, z - you.z) < NEAR) void this.learn(voice.calls);
      }
    }
    for (const h of this.live) h.hear(you, inside);
    if (!this.coming.length) return;
    for (const s of this.coming) s.left -= dt;
    for (const s of this.coming) if (s.left <= 0) this.strike(s, you, inside);
    this.coming = this.coming.filter((s) => s.left > 0);
  }

  private async learn(name: string): Promise<void> {
    this.known.set(name, null);
    const b = await this.open(name);
    if (b) this.known.set(name, b);
    else this.known.delete(name);
  }

  private strike({ it, hard }: Stroke, you: Listener, inside: boolean): void {
    const b = this.known.get(it.voice!.calls);
    if (!b) return;
    const h = new Here(this.c, this.out, it, { of: b, at: 0, long: b.duration, carries: (ears) => hard * tolls(it, ears) }, (over) => this.live.delete(over));
    this.live.add(h);
    h.hear(you, inside);
    this.told.push(hard);
  }
}
