import { desk, loop, LOUD, place, round } from './desk.ts';
import type { Place } from './desk.ts';
import { mixOf, nextBed } from './mix.ts';
import type { Bed, Heard } from './mix.ts';
import { lakeAt, side, voices, waterAt } from './water.ts';
import type { Voice } from './water.ts';
// Plays the world outside and nothing else: real birds, water and wind, recorded in
// national parks (see public/sound/CREDITS.md). No sound here is made by the game.
// Each is fetched when it is first about to be heard: they are large, and larger still once opened.
const KEY = 'valley-sound';
const OFTEN = 0.1; // seconds between one look round and the next: ears are slower than eyes
const THRUSH = 10; // seconds before it sings, that it is fetched

type Lake = (x: number, z: number) => number;
/** Where your ears are, and which way you look. */
export interface Ears { x: number; z: number; high: number; ahead: readonly [x: number, z: number] }

export class Speaker {
  /** for the check that listens: what the sound of the valley is made with */
  readonly parts = { desk, loop, place, round, mixOf, LOUD };
  on = true;
  private c: AudioContext | null = null;
  private out: GainNode | null = null;
  private readonly beds = new Map<Bed, GainNode>();
  private readonly asked = new Set<Bed>();
  /** one at a time, so that opening them never holds up the picture */
  private fetching = false;
  private thrush: Promise<AudioBuffer | null> | null = null;
  private due = 14;
  private since = OFTEN;
  /** what has a place of its own: all else is all around you */
  private readonly places: Partial<Record<Bed, Place>> = {};
  private readonly lake: Lake;
  private readonly water: readonly Voice[];

  constructor(streams: Parameters<typeof voices>[0], lake: Lake) {
    this.lake = lake;
    this.water = voices(streams, lake);
    try {
      this.on = localStorage.getItem(KEY) !== 'off';
    } catch { /* sound on */ }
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
    for (const name of ['stream', 'marsh'] as const) this.places[name] = place(c, this.out);
    this.level();
  }
  toggle(): boolean {
    this.on = !this.on;
    try {
      localStorage.setItem(KEY, this.on ? 'on' : 'off');
    } catch { /* kept until the page closes */ }
    this.start();
    this.level();
    return this.on;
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

  update(ears: Ears, now: Omit<Heard, 'toLake' | 'stream' | 'high'>, dt: number): void {
    if (this.c?.state !== 'running' || !this.on) return;
    this.since += dt;
    if (this.since < OFTEN) return;
    const { x, z, high, ahead } = ears;
    const stream = waterAt(this.water, x, high, z);
    for (const [name, from] of [['stream', stream], ['marsh', lakeAt(this.lake, x, z)]] as const) {
      const { right, behind } = side(from, ahead);
      this.places[name]!.turn(right, behind);
    }
    const mix = mixOf({ ...now, high, toLake: Math.max(0, this.lake(x, z)), stream: stream.loud });
    for (const [name, g] of this.beds) g.gain.setTargetAtTime(mix[name], this.c.currentTime, 1.6);
    void this.fetchNext(mix);
    this.due -= this.since; // now and then a thrush sings by itself in the woods
    this.since = 0;
    if (this.due < THRUSH && now.stars <= 0.25) this.thrush ??= this.open('thrush');
    if (this.due > 0) return;
    this.due = 38 + Math.random() * 50;
    if (now.stars <= 0.25) void this.thrush?.then((b) => this.sing(b));
  }
  private sing(b: AudioBuffer | null): void {
    if (!b || !this.c) return;
    const [s, g] = [this.c.createBufferSource(), this.c.createGain()];
    s.buffer = b;
    g.gain.value = 0.35 + Math.random() * 0.25;
    s.connect(g).connect(this.out!);
    s.start();
  }
}
