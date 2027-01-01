import { clamp } from './geo.ts';
// The garden's recordings: birds by day, crickets by night, the marsh by the water. They begin with the first touch, as browsers want it.
const LOOPS = ['day', 'night', 'marsh'] as const;
const ONCE = ['knock'] as const;
const KEY = 'lantern-halt-quiet';

export class Sound {
  private ac: AudioContext | null = null;
  private all: GainNode | null = null;
  private readonly loops = new Map<string, GainNode>();
  private readonly once = new Map<string, AudioBuffer>();
  quiet = localStorage.getItem(KEY) === '1';

  private readonly folder: string;

  constructor(folder: string) {
    this.folder = folder;
  }

  wake(): void {
    if (this.ac) {
      if (this.ac.state !== 'running') void this.ac.resume();
      return;
    }
    const ac = (this.ac = new AudioContext());
    this.all = ac.createGain();
    this.all.gain.value = this.quiet ? 0 : 1;
    this.all.connect(ac.destination);
    for (const name of [...LOOPS, ...ONCE]) {
      fetch(`${this.folder}/${name}.mp3`)
        .then((r) => r.arrayBuffer())
        .then((b) => ac.decodeAudioData(b))
        .then((b) => {
          if (!(LOOPS as readonly string[]).includes(name)) {
            this.once.set(name, b);
            return;
          }
          const source = ac.createBufferSource();
          const gain = ac.createGain();
          source.buffer = b;
          source.loop = true;
          gain.gain.value = 0;
          source.connect(gain).connect(this.all!);
          source.start();
          this.loops.set(name, gain);
        })
        .catch(() => {
          /* the garden is fine without it */
        });
    }
  }
  hush(quiet: boolean): void {
    this.quiet = quiet;
    localStorage.setItem(KEY, quiet ? '1' : '0');
    this.all?.gain.setTargetAtTime(quiet ? 0 : 1, this.ac!.currentTime, 0.1);
  }
  /** How loud each is now: by the light, by how near the water is, and how much of it comes through the walls. */
  live(dusk: number, water: number, through = 1): void {
    const near = clamp(1 - water / 7, 0, 1);
    const loud = { day: 0.5 * (1 - dusk), night: 0.4 * dusk, marsh: 0.3 * near * near };
    for (const [name, g] of this.loops) g.gain.setTargetAtTime(loud[name as keyof typeof loud] * through, this.ac!.currentTime, 0.6);
  }
  play(name: (typeof ONCE)[number], loud = 1, pitch = 1): void {
    const b = this.once.get(name);
    if (!b || !this.ac) return;
    const source = this.ac.createBufferSource();
    const gain = this.ac.createGain();
    source.buffer = b;
    source.playbackRate.value = pitch;
    gain.gain.value = loud;
    source.connect(gain).connect(this.all!);
    source.start();
  }
}
