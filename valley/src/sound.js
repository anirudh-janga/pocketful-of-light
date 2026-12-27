import { isle } from './isles/here.js';
import { field, dWater, lakeEdge, quietEdge } from './land.js';
import { light } from './light.js';
import { clamp, ss } from './util.js';
// What you hear is the world outside and nothing else: real birds, water and
// wind, recorded in national parks (see public/sound/CREDITS.md). They fade in
// and out with the place and the hour. No sound here is made by the game.
const KEY = 'valley-sound', FALLS = isle.falls, VOICE = isle.voices || {};
// how loud each recording is, so the mix can be balanced (rms)
export const BEDS = { dawn: 0.028, day: 0.02, marsh: 0.022, night: 0.022, stream: 0.045, pines: 0.04 }, CALLS = { thrush: 0.04 };
// The page round this one keeps the speaker and the recordings while places change.
const SHELL = parent !== window && parent.railway ? parent : window, KEPT = (SHELL.heard ??= {});
const SEAM = 0.5; // each loop carries half a second of itself at both ends, so it joins without a gap
export class Sound {
  constructor() { let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* sound on */ } this.on = on; this.due = 14; this.buf = (KEPT.buf ??= {}); this.bed = {}; this.mix = {}; this.muffle = 0; }
  start() {
    const Player = SHELL.AudioContext || SHELL.webkitAudioContext; if (this.c || !Player) return this.wake(); KEPT.stop?.(); const c = (this.c = KEPT.c ??= new Player());
    this.out = c.createGain(); this.out.gain.value = 0; const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 3; this.wall = c.createBiquadFilter(); this.wall.type = 'lowpass'; this.wall.frequency.value = 16000; this.out.connect(this.wall).connect(lim).connect(c.destination);
    KEPT.stop = () => { this.out.gain.setTargetAtTime(0, c.currentTime, 0.4); for (const b of Object.values(this.bed)) b.s.stop(c.currentTime + 2); }; this.wake();
  }
  // the recordings arrive one by one once sound is wanted, so the valley opens just as fast
  load() { return (this.loading ??= (async () => { for (const n of ['day', 'pines', 'stream', 'dawn', 'night', 'marsh', ...Object.keys(CALLS)]) for (let go = 0; go < 2; go++) try { if (!this.buf[n]) { const r = await fetch(`sound/${n}.mp3`); if (!r.ok) throw new Error(r.status); const raw = await r.arrayBuffer(); this.buf[n] = await new Promise((ok, no) => this.c.decodeAudioData(raw, ok, no)); } if (n in BEDS) this.bed[n] = this.loop(n); break; } catch { /* a valley with one voice fewer is still a valley */ } if (this.bed.stream) this.bed.falls = this.loop('stream', 0.62, 1500); })()); }
  loop(n, rate = 1, cut = 9000) { const c = this.c, b = this.buf[n], s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = SEAM / 2; s.loopEnd = Math.min(b.duration, Math.floor(b.duration - SEAM * 2 + 0.1) + SEAM / 2); s.playbackRate.value = rate; k.type = 'lowpass'; k.frequency.value = cut; g.gain.value = 0; s.connect(k).connect(g).connect(this.out); s.start(0, SEAM / 2 + Math.random() * (b.duration - SEAM * 3)); return { g, k, s }; }
  wake() { this.c?.resume?.().catch?.(() => {}); if (this.c && this.on) this.load(); this.level(); }
  level() { if (this.c) this.out.gain.setTargetAtTime(this.on && !this.quiet ? 2.1 : 0, this.c.currentTime, this.on ? 0.8 : 0.15); }
  toggle() { this.on = !this.on; try { localStorage.setItem(KEY, this.on ? 'on' : 'off'); } catch { /* kept until the page closes */ } this.start(); this.wake(); return this.on; }
  call(n, vol) { const b = this.buf[n]; if (!b) return; const c = this.c, s = c.createBufferSource(), g = c.createGain(), pan = c.createStereoPanner?.(); s.buffer = b; g.gain.value = vol; s.connect(g); if (pan) { pan.pan.value = Math.random() * 1.2 - 0.6; g.connect(pan).connect(this.out); } else g.connect(this.out); s.start(); }
  // how much of each recording belongs to this place and hour
  balance(world, P) {
    const h = world.hour, night = ss(0.1, 0.5, light.uStar.value), e = Math.min(lakeEdge(P.x, P.z), quietEdge(P.x, P.z)), low = ss(40, 6, P.y - 2), shore = ss(20, 0, e) * low, run = e < 6 ? 0 : ss(11, 0.5, field(dWater, P.x, P.z)) * low, morning = ss(4.3, 5.6, h) * ss(9.6, 7.8, h), evening = ss(17, 18.6, h) * ss(21, 19.8, h), awake = 1 - night;
    const falls = FALLS ? ss(48, 5, Math.hypot(P.x - FALLS[0], P.z - FALLS[1])) : 0;
    const m = { dawn: 0.85 * Math.max(morning, evening * 0.45) * awake, day: 0.9 * awake * (1 - 0.7 * morning), marsh: 0.75 * shore * awake, night: night * (0.16 + 0.5 * Math.max(shore, run * 0.5)), stream: 0.75 * run + 0.1 * shore, falls: 1.7 * falls, pines: 0.2 + 0.08 * Math.sin(world.t * 0.19) + 0.05 * Math.sin(world.t * 0.47) + 0.28 * clamp((P.y - 8) / 50) }; for (const n in VOICE) m[n] = (m[n] || 0) * VOICE[n]; return m;
  }
  update(world, cam, dt) {
    if (!this.c || !this.on || this.c.state !== 'running') return; const P = cam.position, t = this.c.currentTime, m = (this.mix = this.balance(world, P)); for (const n in m) this.bed[n]?.g.gain.setTargetAtTime(m[n] * (1 - 0.6 * this.muffle), t, this.muffle ? 0.6 : 1.6);
    this.wall.frequency.setTargetAtTime(16000 - 15300 * this.muffle, t, 0.5); // the world outside, through the walls of a carriage in a tunnel
    // now and then a thrush sings by itself in the woods
    this.due -= dt; if (this.due < 0) { if (light.uStar.value < 0.25 && this.muffle < 0.2) this.call('thrush', 0.35 + Math.random() * 0.25); this.due = 38 + Math.random() * 50; }
  }
}
