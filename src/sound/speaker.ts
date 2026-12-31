import { carries, tolls } from './callers.ts';
import type { Caller } from './callers.ts';
import { Calls } from './calls.ts';
import { desk, loop, LOUD, place, round } from './desk.ts';
import type { Place } from './desk.ts';
import { mixOf, nextBed } from './mix.ts';
import type { Bed, Heard } from './mix.ts';
import { Ring } from './ring.ts';
import { Rails } from './rails.ts';
import { reach } from './perch.ts';
import type { Spot } from './perch.ts';
import { Thrush } from './thrush.ts';
import type { Listener, Moment } from './thrush.ts';
import { lakeAt, side, voices, waterAt } from './water.ts';
import type { Voice } from './water.ts';
import { settle, yearOf } from './year.ts';
import type { Year } from './year.ts';
import type { Train } from './wheels.ts';
// Plays the world outside, and softly the train: real birds, water, wind and wheels (see public/sound/CREDITS.md). No sound here is made by the game.
// Each is fetched when it is first about to be heard: they are large, and larger still once opened.
const OFTEN = 0.1; // seconds between one look round and the next: ears are slower than eyes

type Lake = (x: number, z: number) => number;
type Now = Omit<Heard, 'toLake' | 'stream' | 'high'> & Omit<Moment, 'thrush'> & { train?: Train };

export class Speaker {
  /** for the check that listens: what the sound of the valley is made with */
  readonly parts = { desk, loop, place, round, mixOf, yearOf, Rails, reach, carries, tolls, LOUD };
  on = true;
  private c: AudioContext | null = null;
  private out: GainNode | null = null;
  private readonly beds = new Map<Bed, GainNode>();
  private readonly asked = new Set<Bed>();
  /** one at a time, so that opening them never holds up the picture */
  private fetching = false;
  private thrush: Thrush | null = null;
  private calls: Calls | null = null;
  private ring: Ring | null = null;
  private rails: Rails | null = null;
  private readonly tops: () => readonly Spot[];
  private readonly callers: () => readonly Caller[];
  /** the year as it is heard: it follows the real one slowly */
  private year: Year | null = null;
  private since = OFTEN;
  /** what has a place of its own: all else is all around you */
  private readonly places: Partial<Record<Bed, Place>> = {};
  private readonly lake: Lake;
  private readonly water: readonly Voice[];

  constructor(streams: Parameters<typeof voices>[0], lake: Lake, tops: () => readonly Spot[], callers: () => readonly Caller[]) {
    this.callers = callers;
    this.tops = tops;
    this.lake = lake;
    this.water = voices(streams, lake);
  }

  /** Browsers only allow sound after you have pressed something. */
  start(): void {
    if (this.c) {
      void this.c.resume();
      return;
    }
    if (!this.on || !globalThis.AudioContext) return;
    const c = (this.c = new AudioContext());
    this.out = desk(c);
    for (const name of ['stream', 'marsh', 'night'] as const) this.places[name] = place(c, this.out);
    this.thrush = new Thrush(c, this.out, this.tops, () => this.open('thrush'));
    this.calls = new Calls(c, this.out, this.callers, (name) => this.open(name));
    this.ring = new Ring(c, this.out, this.callers, (name) => this.open(name));
    this.rails = new Rails(c, this.out, (name) => this.open(name));
    this.level();
  }
  listen(on: boolean): void {
    if (on === this.on) return;
    this.on = on;
    this.year = null; // the year went on while you heard nothing
    this.start();
    this.level();
  }
  /** You did something with it: an animal may have something to say, and a bell rings. */
  used(it: Caller): void {
    if (this.c?.state !== 'running' || !this.on) return;
    if (it.voice?.rung) this.ring?.pulled(it);
    else this.calls?.petted(it);
  }
  private level(): void {
    if (this.c) this.out!.gain.setTargetAtTime(this.on ? LOUD : 0, this.c.currentTime, this.on ? 0.8 : 0.15);
  }

  private async open(name: string): Promise<AudioBuffer | null> {
    try {
      const r = await fetch(`sound/${name}.mp3`);
      return r.ok ? await this.c!.decodeAudioData(await r.arrayBuffer()) : null;
    } catch {
      return null; // a valley with one voice fewer is still a valley
    }
  }
  /** Fetches the bed that is most wanted here, and lets it in quietly. */
  private async fetchNext(mix: Record<Bed, number>): Promise<void> {
    const name = this.fetching ? null : nextBed(mix, this.asked);
    if (!name) return;
    this.asked.add(name);
    this.fetching = true;
    const b = await this.open(name);
    if (b) this.beds.set(name, loop(this.c!, b, this.places[name]?.into ?? this.out!, Math.random()));
    this.fetching = false;
  }

  update(ears: Listener, now: Now, dt: number): void {
    if (this.c?.state !== 'running' || !this.on) {
      this.rails?.unheard();
      return;
    }
    this.since += dt;
    if (this.since < OFTEN) return;
    const { x, z, high, ahead } = ears;
    const stream = waterAt(this.water, x, high, z);
    const lake = lakeAt(this.lake, x, z);
    for (const [name, from] of [['stream', stream], ['marsh', lake], ['night', lake]] as const) {
      const { right, behind } = side(from, ahead);
      this.places[name]!.turn(right, behind);
    }
    const year = (this.year = settle(this.year ?? now.year, now.year, this.since));
    const mix = mixOf({ ...now, year, high, toLake: Math.max(0, this.lake(x, z)), stream: stream.loud });
    for (const [name, g] of this.beds) g.gain.setTargetAtTime(mix[name], this.c.currentTime, 1.6);
    void this.fetchNext(mix);
    this.thrush?.update(ears, { ...now, thrush: year.thrush }, this.since);
    this.calls?.update(ears, { ...now, thrush: year.thrush }, this.since);
    this.ring?.update(ears, now.inside, this.since);
    if (now.train) this.rails?.update(ears, now.train, mix.day + mix.dawn, this.since);
    this.since = 0;
  }
}
