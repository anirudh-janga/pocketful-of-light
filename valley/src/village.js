import { hAt, slope, field, trail, pad, home, dWater, dRail, dPath, dHome, PATHS, RUNS, lakeEdge, quietEdge, solids } from './land.js';
import { railAt, gapAt } from './track.js';
import { dice, hash } from './util.js';
// Where every building stands. The ground is levelled for each one before
// anything is planted. homes.js draws them.
export const HOMES = [], { rnd, pick, rr } = dice(53);
const R = { chalet: 2.0, cottage: 1.9, timber: 1.9, mill: 1.9, farm: 2.4, barn: 2.6, chapel: 2.3, hut: 1.4, station: 1.9, teahouse: 2.5 };
export const NAMES = { chalet: 'Flower-balcony chalet', cottage: 'Thatched cottage', timber: 'Timbered house', mill: 'Water mill', farm: 'Stone farmhouse', barn: 'Hay barn', chapel: 'Chapel', hut: 'Shepherd hut', station: 'Village station', teahouse: 'Tea house' };
const fits = (x, z, r, steep = 0.62) => field(dRail, x, z) > Math.min(7.8, r + 4.6) && field(dWater, x, z) > r + 2.4 && field(dHome, x, z) > r + 2.9 && slope(x, z, 1.6) < steep && quietEdge(x, z) > 16 && hAt(x, z) > 1;
export function build(type, x, z, ry, o = {}) { const r = R[type], y = o.flat === false ? hAt(x, z) : pad(x, z, r + 0.5, o.y ?? hAt(x, z), 3); home(x, z, r * 0.86); solids.push([x, z, r + 0.3]); const h = { type, x, z, y, ry, r, ...o }; HOMES.push(h); return h; }
const nearest = (x, z) => { let b = null; for (const p of PATHS) for (const q of p.line) { const d = Math.hypot(q.x - x, q.z - z); if (!b || d < b.d) b = { d, x: q.x, z: q.z }; } return b; };
export const front = (h, d = 0, s = 0) => [h.x + Math.sin(h.ry) * d + Math.cos(h.ry) * s, h.z + Math.cos(h.ry) * d - Math.sin(h.ry) * s];

// the station, on the levellest stretch of line below the village
export const STATION = (() => { let best = 32, low = 1e9; for (let s = 16; s < 74; s += 0.5) { let w = 0; for (let k = -13; k <= 1; k++) w += Math.abs(gapAt(s + k) - 0.34) + (field(dWater, railAt(s + k, {}).x, railAt(s + k, {}).z) < 5 ? 2 : 0); if (w < low) { low = w; best = s; } } return best; })();
{ const a = railAt(STATION - 6, {}), b = railAt(STATION - 5, {}), l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, x = a.x + nx * 3.5, z = a.z + nz * 3.5; build('station', x, z, Math.atan2(-nx, -nz), { y: a.y - 0.34 }); const n = nearest(x + nx * 3, z + nz * 3); if (n.d < 26) trail(x + nx * 2.6, z + nz * 2.6, n.x, n.z); }
// the mill stands on the bank of its stream
export const MILL = (() => { const r = RUNS.find((q) => q.name === 'mill'); let best; r.path.forEach((p, i) => { if (i < 20 || i > r.path.length - 40) return; const q = r.path[i + 4], l = Math.hypot(q.x - p.x, q.z - p.z), nx = -(q.z - p.z) / l, nz = (q.x - p.x) / l; for (const s of [-1, 1]) { const x = p.x + nx * s * (r.w + 1.75), z = p.z + nz * s * (r.w + 1.75); if (field(dRail, x, z) < 7.7 || hAt(x, z) > 9) continue; const w = slope(x, z, 2) + Math.abs(hAt(x, z) - p.y - 0.3) * 0.3; if (!best || w < best.w) best = { w, x, z, y: p.y, wx: p.x, wz: p.z, ry: Math.atan2(-nx * s, -nz * s) }; } }); build('mill', best.x, best.z, best.ry - Math.PI / 2, { y: best.y + 0.32, water: best }); return best; })();
// a chapel on a rise above the village, with a long view
{ let best; for (let k = 0; k < 900; k++) { const x = rr(-104, -66), z = rr(28, 72); if (!fits(x, z, 2.3, 0.55)) continue; const n = nearest(x, z); if (n.d < 4 || n.d > 11) continue; const w = hAt(x, z) - Math.abs(hAt(x, z) - 14) * 0.6 - slope(x, z, 5) * 3; if (!best || w > best.w) best = { w, x, z }; } build('chapel', best.x, best.z, Math.atan2(5 - best.x, 22 - best.z)); }
// homes along the paths, facing the view
const DESIGN = ['chalet', 'cottage', 'timber', 'chalet', 'cottage', 'chalet', 'timber'];
function along(p, from, to, want, gap, types = DESIGN) { const L = PATHS[p].line; let got = 0, last = -99; for (let i = Math.floor(from * L.length); i < to * L.length - 3 && got < want; i++) { if (i - last < gap / 0.4) continue; const a = L[i], b = L[i + 2], l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, first = hash(i, p) < 0.5 ? 1 : -1; for (const s of [first, -first]) for (const off of [3.7, 4.6, 5.6]) { const t = types[(got + p) % types.length], x = a.x + nx * s * off, z = a.z + nz * s * off; if (last === i || !fits(x, z, R[t], 0.72) || field(dPath, x, z) < 3.3) continue; const view = Math.atan2(5 - x, 22 - z), door = Math.atan2(-nx * s, -nz * s), away = Math.abs(Math.atan2(Math.sin(view - door), Math.cos(view - door))); build(t, x, z, (away > 1.9 ? view : door) + rr(-0.16, 0.16), { hero: HOMES.filter((h) => h.hero).length < 5 && t === 'chalet' }); got++; last = i; } } return got; }
along(1, 0.02, 0.99, 9, 4.2); along(2, 0, 1, 4, 5); along(3, 0, 1, 4, 5); along(6, 0.05, 0.5, 3, 7, ['cottage', 'timber', 'chalet']); along(0, 0, 1, 7, 26, ['cottage', 'chalet', 'timber']); along(7, 0.2, 1, 3, 8, ['chalet', 'cottage']); along(4, 0.1, 0.6, 2, 12, ['cottage', 'chalet']); along(5, 0.3, 1, 2, 24, ['chalet', 'timber']);
// two farms with their barns, and huts high on the summer pastures
let farms = 0; for (let k = 0; k < 1500 && farms < 2; k++) { const x = rr(-100, 90), z = rr(-90, 100); if (hAt(x, z) > 13 || !fits(x, z, 2.4, 0.4) || nearest(x, z).d > 20 || nearest(x, z).d < 5) continue; const ry = Math.atan2(5 - x, 22 - z), bx = x + Math.cos(ry) * 7.2, bz = z - Math.sin(ry) * 7.2; if (!fits(bx, bz, 2.6, 0.45) || field(dPath, bx, bz) < 3.4 || HOMES.some((h) => h.type === 'farm' && Math.hypot(h.x - x, h.z - z) < 60)) continue; build('farm', x, z, ry); build('barn', bx, bz, ry - 0.3); farms++; }
let huts = 0; for (let k = 0; k < 2500 && huts < 6; k++) { const x = rr(-125, 125), z = rr(-105, 105), y = hAt(x, z); if (y < 17 || y > 34 || !fits(x, z, 1.4, 0.6) || HOMES.some((h) => h.type === 'hut' && Math.hypot(h.x - x, h.z - z) < 34)) continue; build('hut', x, z, Math.atan2(5 - x, 22 - z)); huts++; }
for (const h of HOMES) if (h.type !== 'mill') pad(h.x, h.z, h.r + 0.1, h.y, 1.4); // neighbours may have nudged each other
// a garden path to every door, and a garden beside it
export const GARDEN = [], FENCES = [];
for (const h of HOMES) { const [x, z] = front(h, h.r + 0.1); if (h.type !== 'station') { const n = nearest(x, z); if (n.d < 9 && field(dWater, (x + n.x) / 2, (z + n.z) / 2) > 1.4) trail(x, z, n.x, n.z); }
  if (!['chalet', 'cottage', 'timber', 'farm', 'station'].includes(h.type)) continue; const a = h.r + 1.9, w = h.r + 0.9;
  if (h.type !== 'station') FENCES.push({ h, pts: [[0.2, -w], [a, -w], [a, w], [0.2, w]].map(([d, s]) => front(h, d, s)) });
  const beds = h.type === 'station' ? [] : [[1, 'tulip'], [-1, 'lavender']]; for (const [s, kind] of beds) for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) { const u = 0.62 + (k / 8) * (w - 1), d = a - 0.35 - r * 0.24; const k2 = r === 0 ? kind : r === 1 ? pick(['daisy', 'poppy', 'tulip']) : 'sunflower'; if (k2 === 'sunflower' && k % 3) continue; const [gx, gz] = front(h, k2 === 'sunflower' ? h.r * 0.8 : d, s * u); if (field(dPath, gx, gz) > 0.55) GARDEN.push([gx, gz, k2, rnd()]); }
}

