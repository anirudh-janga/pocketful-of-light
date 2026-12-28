import { isle } from './isles/here.js';
import * as land from './land.js';
import { hAt, slope, field, trail, pad, home, dWater, dRail, dPath, dHome, PATHS, darkEdge, solids } from './land.js';
import { railAt, gapAt } from './track.js';
import { dice, hash } from './util.js';
// Where every building stands. The place says what to build (isles/); this finds level, dry, clear ground for it. The ground is levelled for each one before
// anything is planted. homes.js draws them.
export const HOMES = [], { rnd, pick, rr } = dice(53);
const R = Object.fromEntries(Object.entries(isle.buildings).map(([k, b]) => [k, b.r]));
export const NAMES = Object.fromEntries(Object.entries(isle.buildings).map(([k, b]) => [k, b.name]));
const fits = (x, z, r, steep = 0.62) => field(dRail, x, z) > Math.min(7.8, r + 4.6) && field(dWater, x, z) > r + 2.4 && field(dHome, x, z) > r + 2.9 && slope(x, z, 1.6) < steep && darkEdge(x, z) > 16 && hAt(x, z) > 1;
export function build(type, x, z, ry, o = {}) { const r = R[type], y = o.flat === false ? hAt(x, z) : pad(x, z, r + 0.5, o.y ?? hAt(x, z), 3); home(x, z, r * 0.86); solids.push([x, z, r + 0.3]); const h = { type, x, z, y, ry, r, ...o }; HOMES.push(h); return h; }
const nearest = (x, z) => { let b = null; for (const p of PATHS) for (const q of p.line) { const d = Math.hypot(q.x - x, q.z - z); if (!b || d < b.d) b = { d, x: q.x, z: q.z }; } return b; };
export const front = (h, d = 0, s = 0) => [h.x + Math.sin(h.ry) * d + Math.cos(h.ry) * s, h.z + Math.cos(h.ry) * d - Math.sin(h.ry) * s];

// the station, on the levellest stretch of line below the village
export const STATION = (() => { const [from, to] = isle.station; let best = (from + to) / 2, low = 1e9; for (let s = from; s < to; s += 0.5) { let w = 0; for (let k = -13; k <= 1; k++) w += Math.abs(gapAt(s + k) - 0.34) + (field(dWater, railAt(s + k, {}).x, railAt(s + k, {}).z) < 5 ? 2 : 0); if (w < low) { low = w; best = s; } } return best; })();
{ const a = railAt(STATION - 6, {}), b = railAt(STATION - 5, {}), l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, x = a.x + nx * 3.5, z = a.z + nz * 3.5; build('station', x, z, Math.atan2(-nx, -nz), { y: a.y - 0.34, ...isle.stationOn }); const n = nearest(x + nx * 3, z + nz * 3); if (n.d < 26) trail(x + nx * 2.6, z + nz * 2.6, n.x, n.z); }
// homes along a path, facing it or the view
function along(p, from, to, want, gap, types, o) { const L = PATHS[p].line; let got = 0, last = -99; for (let i = Math.floor(from * L.length); i < to * L.length - 3 && got < want; i++) { if (i - last < gap / 0.4) continue; const a = L[i], b = L[i + 2], l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, first = hash(i, p) < 0.5 ? 1 : -1; for (const s of [first, -first]) for (const off of [3.7, 4.6, 5.6]) { const t = types[(got + p) % types.length], x = a.x + nx * s * off, z = a.z + nz * s * off; if (last === i || !fits(x, z, R[t], 0.72) || field(dPath, x, z) < 3.3) continue; const view = Math.atan2(VX - x, VZ - z), door = Math.atan2(-nx * s, -nz * s), away = Math.abs(Math.atan2(Math.sin(view - door), Math.cos(view - door))); build(t, x, z, (away > 1.9 ? view : door) + rr(-0.16, 0.16), o?.(t) || {}); got++; last = i; } } return got; }
const [VX, VZ] = isle.view;
isle.settle({ build, fits, nearest, along, front, rnd, rr, pick, HOMES, R, land });
for (const h of HOMES) if (!h.water) pad(h.x, h.z, h.r + 0.1, h.y, 1.4); // neighbours may have nudged each other
// a garden path to every door, and a garden beside it
export const GARDEN = [], FENCES = [];
for (const h of HOMES) { const [x, z] = front(h, h.r + 0.1); if (h.type !== 'station') { const n = nearest(x, z); if (n.d < 9 && field(dWater, (x + n.x) / 2, (z + n.z) / 2) > 1.4) trail(x, z, n.x, n.z); }
  if (!isle.gardens.includes(h.type)) continue; const a = h.r + 1.9, w = h.r + 0.9;
  FENCES.push({ h, pts: [[0.2, -w], [a, -w], [a, w], [0.2, w]].map(([d, s]) => front(h, d, s)) });
  const beds = isle.beds; for (const [s, kind] of beds) for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) { const u = 0.62 + (k / 8) * (w - 1), d = a - 0.35 - r * 0.24; const k2 = r === 0 ? kind : r === 1 ? pick(['daisy', 'poppy', 'tulip']) : 'sunflower'; if (k2 === 'sunflower' && k % 3) continue; const [gx, gz] = front(h, k2 === 'sunflower' ? h.r * 0.8 : d, s * u); if (field(dPath, gx, gz) > 0.55) GARDEN.push([gx, gz, k2, rnd()]); }
}

