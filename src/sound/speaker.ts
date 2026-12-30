import { mixOf, nextBed } from './mix.ts';
import type { Bed, Heard } from './mix.ts';
// Plays the world outside and nothing else: real birds, water and wind, recorded in
// national parks (see public/sound/CREDITS.md). No sound here is made by the game.
// Each is fetched when it is first about to be heard: they are large, and larger still once opened.
const KEY = 'valley-sound';
const THRUSH = 10; // seconds before it sings, that it is fetched
const SEAM = 0.5; // each loop carries this much of itself at both ends, so it joins without a gap

export class Speaker {
  on = true;
  private c: AudioContext | null = null;
  private out: GainNode | null = null;
  private readonly beds = new Map<Bed, GainNode>();
  private readonly asked = new Set<Bed>();
  /** one at a time, so that opening them never holds up the picture */
  private fetching = false;
  private thrush: Promise<AudioBuffer | null> | null = null;
  private due = 14;

  constructor() {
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
    this.out = c.createGain();
    this.out.gain.value = 0;
    const even = c.createDynamicsCompressor();
    even.threshold.value = -14;
    even.ratio.value = 3;
    this.out.connect(even).connect(c.destination);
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
    if (this.c) this.out!.gain.setTargetAtTime(this.on ? 2.1 : 0, this.c.currentTime, this.on ? 0.8 : 0.15);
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
    if (b) this.beds.set(name, this.loop(b));
    this.fetching = false;
  }
  private loop(b: AudioBuffer): GainNode {
    const c = this.c!;
    const [s, g] = [c.createBufferSource(), c.createGain()];
    s.buffer = b;
    s.loop = true;
    s.loopStart = SEAM / 2;
    s.loopEnd = Math.min(b.duration, Math.floor(b.duration - SEAM * 2 + 0.1) + SEAM / 2);
    g.gain.value = 0;
    s.connect(g).connect(this.out!);
    s.start(0, SEAM / 2 + Math.random() * Math.max(0, b.duration - SEAM * 3));
    return g;
  }

  update(heard: Heard, dt: number): void {
    if (this.c?.state !== 'running' || !this.on) return;
    const mix = mixOf(heard);
    for (const [name, g] of this.beds) g.gain.setTargetAtTime(mix[name], this.c.currentTime, 1.6);
    void this.fetchNext(mix);
    this.due -= dt; // now and then a thrush sings by itself in the woods
    if (this.due < THRUSH && heard.stars <= 0.25) this.thrush ??= this.open('thrush');
    if (this.due > 0) return;
    this.due = 38 + Math.random() * 50;
    if (heard.stars <= 0.25) void this.thrush?.then((b) => this.sing(b));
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
