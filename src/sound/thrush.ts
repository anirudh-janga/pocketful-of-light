import { place } from './desk.ts';
import type { Place } from './desk.ts';
import { perch, reach, rest, stays } from './perch.ts';
import type { Spot } from './perch.ts';
import { side } from './water.ts';
// One thrush, singing now and then from a tree near you. It is heard from that tree, however you turn or walk.
const EARLY = 10; // seconds before it sings, that its song is fetched
const NIGHT = 0.25; // with more stars out than this, it is asleep
const FEW = 0.2; // the share of thrushes left, below which none sings
const AGAIN = 60; // seconds until a song that could not be fetched is asked for once more
const RISE = 1; // seconds: the wood behind the bird comes in with it
const FALL = 0.4;

export interface Listener { x: number; z: number; high: number; ahead: readonly [x: number, z: number] }
export interface Moment { hour: number; stars: number; inside: boolean; thrush: number }

export class Thrush {
  /** the treetop it sits in */
  at: Spot | null = null;
  /** seconds until it sings again */
  due = 14;
  private readonly c: AudioContext;
  private readonly from: Place;
  private readonly carries: GainNode;
  private readonly open: () => Promise<AudioBuffer | null>;
  private readonly tops: () => readonly Spot[];
  private song: AudioBuffer | null = null;
  private asked = false;

  constructor(c: AudioContext, out: AudioNode, tops: () => readonly Spot[], open: () => Promise<AudioBuffer | null>) {
    this.c = c;
    this.open = open;
    this.tops = tops;
    this.from = place(c, out);
    this.carries = c.createGain();
    this.carries.gain.value = 0;
    this.carries.connect(this.from.into);
  }

  update(you: Listener, now: Moment, dt: number): void {
    this.hear(you, now.inside);
    this.due -= dt;
    const awake = now.stars <= NIGHT && now.thrush > FEW;
    if (!awake) this.due = Math.max(this.due, EARLY); // it does not sing the moment it wakes
    if (this.due < EARLY && !this.song) void this.learn();
    if (this.due > 0 || !this.song) return;
    this.due = this.song.duration + rest(now.hour, Math.random()) / now.thrush;
    if (!this.at || !stays(this.at, you.x, you.z)) this.at = perch(this.tops(), you.x, you.z, Math.random());
    if (!this.at) return;
    this.hear(you, now.inside);
    this.sing(this.song);
  }

  /** Fetches the song. If that fails, it is asked for again after a while. */
  private async learn(): Promise<void> {
    if (this.asked) return;
    this.asked = true;
    this.song = await this.open();
    if (!this.song) this.due = AGAIN;
    this.asked = false;
  }

  private hear(you: Listener, inside: boolean): void {
    if (!this.at) return;
    const { x, z, high, ahead } = you;
    const far = Math.hypot(this.at.x - x, this.at.z - z) || 1;
    const { right, behind } = side({ x: (this.at.x - x) / far, z: (this.at.z - z) / far }, ahead);
    this.from.turn(right, behind);
    this.carries.gain.setTargetAtTime(reach(this.at, x, high, z) * (inside ? 0.7 : 1), this.c.currentTime, 0.2);
  }

  private sing(b: AudioBuffer): void {
    const [s, g, t] = [this.c.createBufferSource(), this.c.createGain(), this.c.currentTime];
    s.buffer = b;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + RISE);
    g.gain.setValueAtTime(1, t + b.duration - FALL);
    g.gain.linearRampToValueAtTime(0, t + b.duration);
    s.connect(g).connect(this.carries);
    s.start();
  }
}
