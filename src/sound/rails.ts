import { mix } from '../lib/numbers.ts';
import { another } from './callers.ts';
import { loop, place } from './desk.ts';
import type { Place } from './desk.ts';
import type { Spot } from './perch.ts';
import type { Listener } from './thrush.ts';
import { side } from './water.ts';
import { hums, knocks, near, nearest, puffs, softly } from './wheels.ts';
import type { Beat, Train } from './wheels.ts';
// Plays the train, from where it is. The wheels and the steam are single recordings, played as the train goes, so that
// they are always in time with what you see. A step is heard one step later: a tenth of a second.
const SLOTS = { knock: 0.5, puff: 0.65 } as const; // seconds each has to itself in its recording, as in check/cut-sounds.cjs
type Single = keyof typeof SLOTS;
type Hum = 'rolling' | 'resting';
const NAMES = ['rolling', 'knock', 'resting', 'puff'] as const; // in the order they are fetched
const FOLLOW = 0.25; // seconds
const CALM = 2; // seconds: the valley grows quiet slowly, and she with it
const AGAIN = 60; // seconds until what could not be fetched is asked for once more
const SOON = 5; // and until the next one is tried
const UNEVEN = [0.8, 1.1] as const; // no two are quite as loud
const BESIDE = 2; // units: nearer than this it is all round you, rather than to one side

export class Rails {
  /** for the check that listens: how many of each were played */
  readonly told: Record<Single, number> = { knock: 0, puff: 0 };
  readonly hums = new Map<Hum, GainNode>();
  private readonly c: BaseAudioContext;
  private readonly open: (name: string) => Promise<AudioBuffer | null>;
  private readonly all: GainNode;
  private readonly coach: Place;
  private readonly engine: Place;
  private readonly singles = new Map<Single, AudioBuffer>();
  private readonly last: Record<Single, number> = { knock: -1, puff: -1 };
  private before: { gone: number; speed: number } | null = null;
  private fetching = false;
  private wait = 0;
  private missing: readonly (Hum | Single)[] = NAMES;

  constructor(c: BaseAudioContext, out: AudioNode, open: (name: string) => Promise<AudioBuffer | null>) {
    [this.c, this.open] = [c, open];
    this.all = c.createGain();
    this.all.connect(out);
    [this.coach, this.engine] = [place(c, this.all), place(c, this.all)];
  }

  update({ x, z, high, ahead }: Listener, train: Train, birds: number, dt: number): void {
    this.all.gain.setTargetAtTime(softly(birds), this.c.currentTime, CALM);
    const you = { x, y: high, z };
    this.wait -= dt;
    if (!this.fetching && this.wait <= 0 && (near(train.engine, you) > 0 || train.coaches.some((s) => near(s, you) > 0))) void this.fetchNext();
    const heard = nearest(train, you);
    this.turn(this.coach, train.yours === heard ? you : train.coaches[heard], you, ahead);
    this.turn(this.engine, train.engine, you, ahead);
    const level = hums(train, you);
    for (const [name, g] of this.hums) g.gain.setTargetAtTime(level[name], this.c.currentTime, FOLLOW);
    if (this.before) {
      this.play('knock', this.coach, knocks(train, this.before.gone, you), dt);
      this.play('puff', this.engine, puffs(train, this.before, you), dt);
    }
    this.before = { gone: train.gone, speed: train.speed };
  }

  /** She goes on while nothing is heard, and what she passes meanwhile is not made up for. */
  unheard(): void {
    this.before = null;
  }

  private turn(it: Place, from: Spot, you: Spot, ahead: Listener['ahead']): void {
    const [dx, dz] = [from.x - you.x, from.z - you.z];
    const far = Math.max(BESIDE, Math.hypot(dx, dz));
    const { right, behind } = side({ x: dx / far, z: dz / far }, ahead);
    it.turn(right, behind);
  }

  private play(name: Single, from: Place, beats: readonly Beat[], dt: number): void {
    const b = this.singles.get(name);
    if (!b) return;
    const slot = SLOTS[name];
    for (const { after, loud } of beats) {
      const k = (this.last[name] = another(Math.round(b.duration / slot), this.last[name], Math.random()));
      const [s, g] = [this.c.createBufferSource(), this.c.createGain()];
      s.buffer = b;
      g.gain.value = loud * mix(UNEVEN[0], UNEVEN[1], Math.random());
      s.connect(g).connect(from.into);
      s.onended = () => g.disconnect();
      s.start(this.c.currentTime + after * dt, k * slot, slot);
      this.told[name]++;
    }
  }

  /** Fetches what is still missing, one at a time. */
  private async fetchNext(): Promise<void> {
    const [name, ...others] = this.missing;
    if (!name) return;
    this.fetching = true;
    const b = await this.open(name);
    this.missing = b ? others : [...others, name]; // the others need not wait for one that failed
    if (!b) this.wait = others.length ? SOON : AGAIN;
    else if (name === 'rolling' || name === 'resting') {
      const from = name === 'rolling' ? this.coach : this.engine;
      this.hums.set(name, loop(this.c, b, from.into, Math.random()));
    } else this.singles.set(name, b);
    this.fetching = false;
  }
}
