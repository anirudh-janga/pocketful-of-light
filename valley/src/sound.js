import { field, dWater, lakeEdge, quietEdge, PLACES } from './land.js';
import { MOUTHS, LOOP } from './track.js';
import { RAILS } from './land.js';
import { STATION } from './village.js';
import { light } from './light.js';
import { clamp, ss } from './util.js';
// Everything you hear is made here, from noise and simple tones. It follows
// where the camera is and what time it is.
const KEY = 'valley-sound', FALLS = PLACES.find((p) => p.id === 'falls').look, WHISTLES = [(MOUTHS[0] / RAILS.length) * LOOP - 14, STATION - 26, (MOUTHS[1] / RAILS.length) * LOOP + 60];
export class Sound {
  constructor() { let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* sound on */ } this.on = on; this.due = { bird: 1, cricket: 0, bell: 6 }; this.was = new Map(); }
  start() {
    if (this.c || !(window.AudioContext || window.webkitAudioContext)) return this.wake(); const c = (this.c = new (window.AudioContext || window.webkitAudioContext)()), len = c.sampleRate * 3, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let p = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; p = p * 0.6 + w * 0.4; d[i] = p * 1.4; } this.noise = b;
    this.out = c.createGain(); this.out.gain.value = 0; const lim = c.createDynamicsCompressor(); this.out.connect(lim).connect(c.destination);
    const bed = (type, f, q) => { const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = Math.random(); k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k).connect(g).connect(this.out); s.start(); return { g, k }; };
    this.wind = bed('bandpass', 420, 0.5); this.brook = bed('bandpass', 1900, 0.7); this.falls = bed('lowpass', 1100, 0.3); this.wake();
  }
  wake() { this.c?.resume?.().catch?.(() => {}); this.level(); }
  level() { if (this.c) this.out.gain.setTargetAtTime(this.on && !this.quiet ? 0.75 : 0, this.c.currentTime, 0.15); }
  toggle() { this.on = !this.on; try { localStorage.setItem(KEY, this.on ? 'on' : 'off'); } catch { /* kept until the page closes */ } this.start(); this.level(); return this.on; }
  tone(f0, f1, at, dur, vol, type = 'sine') { const c = this.c, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.05); }
  puff(f, dur, vol, q = 0.8) { const c = this.c, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.noise; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(k).connect(g).connect(this.out); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05); }
  whistle(vol, horn) { for (const [at, dur] of horn ? [[0, 0.5], [0.55, 0.8]] : [[0, 0.55], [0.75, 1.5]]) for (const f of horn ? [at ? 311 : 392] : [523, 659, 784]) { this.tone(f * 0.94, f, at, dur, vol * (horn ? 0.5 : 0.3), horn ? 'sawtooth' : 'triangle'); this.tone(f * 2.005, f * 2.01, at, dur, vol * 0.06); } if (!horn) this.puff(2600, 1.9, vol * 0.18); }
  shutter() { if (!this.c || !this.on) return; this.puff(3200, 0.05, 0.5, 2); setTimeout(() => this.puff(1800, 0.07, 0.4, 2), 90); }
  bird() { const k = Math.floor(Math.random() * 4), v = 0.018 + Math.random() * 0.03, f = 2300 + Math.random() * 1500; if (k === 0) for (let i = 0; i < 4 + Math.random() * 5; i++) this.tone(f * (1 + (i % 2) * 0.22), f * 1.35, i * 0.11, 0.08, v); else if (k === 1) { this.tone(f * 1.2, f * 0.85, 0, 0.26, v); this.tone(f * 0.95, f * 0.72, 0.34, 0.32, v); } else if (k === 2) for (let i = 0; i < 9; i++) this.tone(f * 1.5, f * 1.15, i * 0.055, 0.045, v * 0.8); else for (const [i, m] of [1, 1.19, 1.5, 1.33].entries()) this.tone(f * 0.7 * m, f * 0.7 * m * 1.02, i * 0.19, 0.17, v); }
  update(world, cam, dt, held) {
    if (!this.c || !this.on || this.c.state !== 'running') return; const P = cam.position, t = this.c.currentTime, set = (n, v) => n.g.gain.setTargetAtTime(v, t, 0.4), night = light.uStar.value > 0.25, D = this.due; this.said = { birds: !night, crickets: night };
    set(this.wind, 0.05 + 0.045 * Math.sin(world.t * 0.23) + 0.03 * Math.sin(world.t * 0.61) + clamp(P.y / 60) * 0.12); const e = Math.min(lakeEdge(P.x, P.z), quietEdge(P.x, P.z)), w = e < 6 ? 0.055 * ss(8, -2, e) : 0.14 * ss(7, 0.5, field(dWater, P.x, P.z)); set(this.brook, w * ss(26, 4, P.y)); set(this.falls, 0.42 * ss(42, 4, Math.hypot(P.x - FALLS[0], P.z - FALLS[1])));
    D.bird -= dt; if (!night && D.bird < 0) { this.bird(); D.bird = (light.uMist.value > 0.3 ? 0.5 : 1.4) + Math.random() * 3; } D.cricket -= dt; if (night && D.cricket < 0) { const f = 4100 + Math.random() * 500; for (let i = 0; i < 3; i++) this.tone(f, f, i * 0.055, 0.04, 0.012); D.cricket = 0.28 + Math.random() * 0.4; }
    D.bell -= dt; if (D.bell < 0) { D.bell = 2 + Math.random() * 4; const g = world.fauna.groups.find((q) => (q.h.kind === 'cow' || q.h.kind === 'goat') && q.on && Math.hypot(q.h.x - P.x, q.h.z - P.z) < 26); if (g) { const f = 620 + Math.random() * 260; this.tone(f, f * 0.998, 0, 0.7, 0.03); this.tone(f * 2.7, f * 2.69, 0, 0.3, 0.012); } }
    if (held) return; for (const q of world.trains.list) { const o = this.was.get(q) ?? q.s; this.was.set(q, q.s); const d = Math.min(P.distanceTo(q.head), P.distanceTo(q.mid)), near = clamp(1 - d / 60) ** 2; if (Math.floor(q.s / 0.95) !== Math.floor(o / 0.95) && q.kind && q.id !== 'railcar' && near > 0.02) this.puff(Math.floor(q.s / 0.95) % 4 ? 620 : 780, 0.16, near * 0.3); if (Math.floor(q.s / 2.6) !== Math.floor(o / 2.6) && near > 0.05) { this.puff(210, 0.06, near * 0.3, 1.5); setTimeout(() => this.puff(180, 0.06, near * 0.24, 1.5), 85); } for (const m of WHISTLES) { const a = ((o - m) % LOOP + LOOP) % LOOP, b = ((q.s - m) % LOOP + LOOP) % LOOP; if (a > LOOP * 0.9 && b < LOOP * 0.1) this.whistle(0.12 + 0.5 * clamp(1 - d / 120), q.id === 'railcar'); } }
  }
}
