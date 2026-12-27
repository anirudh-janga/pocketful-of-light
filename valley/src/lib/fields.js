import { ss, noise } from '../util.js';
// Ploughed fields, sown in straight bands. A field is { x, z, w, d, turn, band, sown }:
// its middle, size, how far it is turned, the width of a band, and what grows in
// each band in order. ask(x, z) gives the band there, or null on other ground.
export const fields = (list) => { const F = list.map((f) => ({ band: 2.6, turn: 0, ...f, c: Math.cos(f.turn || 0), s: Math.sin(f.turn || 0) })); return (x, z) => { for (const f of F) { const dx = x - f.x, dz = z - f.z, u = dx * f.c + dz * f.s, v = dz * f.c - dx * f.s, rim = Math.min(f.w / 2 - Math.abs(u), f.d / 2 - Math.abs(v)) + (noise(x / 3, z / 3) - 0.5) * 0.5; if (rim < 0) continue; const q = (u + f.w / 2) / f.band, i = Math.floor(q), t = q - i; return { f, i, t, v, rim, kind: f.sown[((i % f.sown.length) + f.sown.length) % f.sown.length], full: ss(0, 0.13, t) * ss(1, 0.87, t) * ss(0, 0.4, rim) }; } return null; }; };
