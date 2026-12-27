import { field, dWater, lakeEdge, quietEdge, PLACES, RAILS } from './land.js';
import { MOUTHS, LOOP } from './track.js';
import { STATION } from './village.js';
import { light } from './light.js';
import { clamp, ss } from './util.js';
// What you hear is the valley itself: real birds, water and wind, recorded in
// national parks (see public/sound/CREDITS.md). They fade in and out with the
// place and the hour. The train passes softly underneath.
const KEY = 'valley-sound', FALLS = PLACES.find((p) => p.id === 'falls').look, WHISTLES = [(MOUTHS[0] / RAILS.length) * LOOP - 14, STATION - 26, (MOUTHS[1] / RAILS.length) * LOOP + 60];
// how loud each recording is, so the mix can be balanced (rms)
export const BEDS = { dawn: 0.028, day: 0.02, marsh: 0.022, night: 0.022, stream: 0.045, pines: 0.04, steam: 0.063 }, CALLS = { thrush: 0.04, loon: 0.035 };
const SEAM = 0.5; // each loop carries half a second of itself at both ends, so it joins without a gap
export class Sound {
  constructor() { let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* sound on */ } this.on = on; this.due = { call: 14, bell: 8, whistle: 0 }; this.was = new Map(); this.buf = {}; this.bed = {}; this.mix = {}; this.loud = { nature: 0, train: 0 }; }
  start() {
    if (this.c || !(window.AudioContext || window.webkitAudioContext)) return this.wake(); const c = (this.c = new (window.AudioContext || window.webkitAudioContext)());
    this.out = c.createGain(); this.out.gain.value = 0; const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 3; this.out.connect(lim).connect(c.destination);
    // the train is heard through the air: its sharp edges are taken off
    this.soft = c.createBiquadFilter(); this.soft.type = 'lowpass'; this.soft.frequency.value = 1500; this.soft.connect(this.out);
    const len = c.sampleRate, b = c.createBuffer(1, len, len), d = b.getChannelData(0); let p = 0; for (let i = 0; i < len; i++) { p = p * 0.7 + (Math.random() * 2 - 1) * 0.3; d[i] = p; } this.noise = b; this.wake();
  }
  // the recordings arrive one by one once sound is wanted, so the valley opens just as fast
  load() { return (this.loading ??= (async () => { for (const n of ['day', 'pines', 'stream', 'dawn', 'steam', 'night', 'marsh', ...Object.keys(CALLS)]) for (let go = 0; go < 2; go++) try { const r = await fetch(`sound/${n}.mp3`); if (!r.ok) throw new Error(r.status); const raw = await r.arrayBuffer(); this.buf[n] = await new Promise((ok, no) => this.c.decodeAudioData(raw, ok, no)); if (n in BEDS && n !== 'steam') this.bed[n] = this.loop(n); break; } catch { /* a valley with one voice fewer is still a valley */ } if (this.bed.stream) this.bed.falls = this.loop('stream', 0.62, 1500); })()); }
  loop(n, rate = 1, cut = 9000) { const c = this.c, b = this.buf[n], s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = SEAM / 2; s.loopEnd = Math.min(b.duration, Math.floor(b.duration - SEAM * 2 + 0.1) + SEAM / 2); s.playbackRate.value = rate; k.type = 'lowpass'; k.frequency.value = cut; g.gain.value = 0; s.connect(k).connect(g).connect(this.out); s.start(0, SEAM / 2 + Math.random() * (b.duration - SEAM * 3)); return { g, k, s }; }
  wake() { this.c?.resume?.().catch?.(() => {}); if (this.c && this.on) this.load(); this.level(); }
  level() { if (this.c) this.out.gain.setTargetAtTime(this.on && !this.quiet ? 2.1 : 0, this.c.currentTime, this.on ? 0.8 : 0.15); }
  toggle() { this.on = !this.on; try { localStorage.setItem(KEY, this.on ? 'on' : 'off'); } catch { /* kept until the page closes */ } this.start(); this.wake(); return this.on; }
  tone(f0, f1, at, dur, vol, type = 'sine', to = this.out) { const c = this.c, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(dur, 0.35)); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.12, dur * 0.25)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.05); }
  // a breath of real steam, rising and falling, never a sharp click
  puff(f, dur, vol, q = 0.7, to = this.soft) { const c = this.c, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime, b = this.buf.steam || this.noise; s.buffer = b; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(k).connect(g).connect(to); s.start(t, Math.random() * Math.max(0, b.duration - dur - 0.2)); s.stop(t + dur + 0.05); }
  whistle(vol, horn) { for (const [at, dur] of horn ? [[0, 0.7]] : [[0, 0.6], [0.7, 1.8]]) for (const f of horn ? [311, 392] : [440, 554, 659]) this.tone(f * 0.96, f, at, dur, vol * 0.3, 'triangle', this.soft); if (!horn) this.puff(1300, 2.1, vol * 0.5); }
  shutter() { if (!this.c || !this.on) return; this.puff(3200, 0.05, 0.5, 2, this.out); setTimeout(() => this.puff(1800, 0.07, 0.4, 2, this.out), 90); }
  call(n, vol) { const b = this.buf[n]; if (!b) return; const c = this.c, s = c.createBufferSource(), g = c.createGain(), pan = c.createStereoPanner?.(); s.buffer = b; g.gain.value = vol; s.connect(g); if (pan) { pan.pan.value = Math.random() * 1.2 - 0.6; g.connect(pan).connect(this.out); } else g.connect(this.out); s.start(); }
  // how much of each recording belongs to this place and hour
  balance(world, P) {
    const h = world.hour, night = ss(0.1, 0.5, light.uStar.value), e = Math.min(lakeEdge(P.x, P.z), quietEdge(P.x, P.z)), low = ss(40, 6, P.y - 2), shore = ss(20, 0, e) * low, run = e < 6 ? 0 : ss(11, 0.5, field(dWater, P.x, P.z)) * low, morning = ss(4.3, 5.6, h) * ss(9.6, 7.8, h), evening = ss(17, 18.6, h) * ss(21, 19.8, h), awake = 1 - night;
    const falls = ss(48, 5, Math.hypot(P.x - FALLS[0], P.z - FALLS[1]));
    return { dawn: 0.85 * Math.max(morning, evening * 0.45) * awake, day: 0.9 * awake * (1 - 0.7 * morning), marsh: 0.75 * shore * awake, night: night * (0.16 + 0.5 * Math.max(shore, run * 0.5)), stream: 0.75 * run + 0.1 * shore, falls: 1.7 * falls, pines: 0.2 + 0.08 * Math.sin(world.t * 0.19) + 0.05 * Math.sin(world.t * 0.47) + 0.28 * clamp((P.y - 8) / 50) };
  }
  update(world, cam, dt, held) {
    if (!this.c || !this.on || this.c.state !== 'running') return; const P = cam.position, t = this.c.currentTime, night = light.uStar.value > 0.25, D = this.due; const m = (this.mix = this.balance(world, P)); let sum = 0; for (const n in m) { this.bed[n]?.g.gain.setTargetAtTime(m[n], t, 1.6); sum += (m[n] * (BEDS[n] || BEDS.stream)) ** 2; } this.loud.nature = Math.sqrt(sum);
    // now and then one voice by itself: a thrush in the woods, a loon far out on the water
    D.call -= dt; if (D.call < 0) { const n = night ? 'loon' : 'thrush', wet = Math.min(lakeEdge(P.x, P.z), quietEdge(P.x, P.z)); if (!night || wet < 45) this.call(n, night ? 0.5 * ss(60, 0, wet) : 0.35 + Math.random() * 0.25); D.call = 38 + Math.random() * 50; }
    D.bell -= dt; if (D.bell < 0) { D.bell = 4 + Math.random() * 7; const g = world.fauna.groups.find((q) => (q.h.kind === 'cow' || q.h.kind === 'goat') && q.on && Math.hypot(q.h.x - P.x, q.h.z - P.z) < 26); if (g) { const f = 560 + Math.random() * 200; this.tone(f, f * 0.998, 0, 0.8, 0.012); this.tone(f * 2.7, f * 2.69, 0, 0.35, 0.004); } }
    D.whistle -= dt; if (held) return; let near = 0;
    for (const q of world.trains.list) { const o = this.was.get(q) ?? q.s; this.was.set(q, q.s); const d = Math.min(P.distanceTo(q.head), P.distanceTo(q.mid)), n = clamp(1 - d / 45) ** 2; near = Math.max(near, n);
      if (Math.floor(q.s / 1.9) !== Math.floor(o / 1.9) && q.id !== 'railcar' && n > 0.03) this.puff(Math.floor(q.s / 1.9) % 4 ? 430 : 520, 0.5, n * 0.3); // slow breaths of steam
      if (Math.floor(q.s / 5.2) !== Math.floor(o / 5.2) && n > 0.05) { this.puff(150, 0.16, n * 0.28, 1.1); setTimeout(() => this.c && this.puff(130, 0.18, n * 0.22, 1.1), 170); } // wheels over a rail joint
      for (const w of WHISTLES) { const a = (((o - w) % LOOP) + LOOP) % LOOP, b = (((q.s - w) % LOOP) + LOOP) % LOOP; if (a > LOOP * 0.9 && b < LOOP * 0.1 && D.whistle < 0 && d < 140) { this.whistle(0.02 + 0.05 * clamp(1 - d / 140), q.id === 'railcar'); D.whistle = 90; } } }
    this.loud.train = near * 0.3 * BEDS.steam * 0.6;
  }
}
