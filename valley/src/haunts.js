import { hAt, field, dWater, dHome, open, lakeEdge, QUIET, RAILS, X0, Z0, W, D } from './land.js';
import { all, cover } from './woods.js';
import { inTea } from './tea.js';
import { HOMES, front } from './village.js';
import { FLEET, JETTY } from './boats.js';
import { dice, ss } from './util.js';
// Where each kind of animal lives. Every place is a circle of clear ground (or
// quiet water) that its animals never leave, most of them in sight of the line.
const { rnd, rr } = dice(311);
export const railGap = (x, z) => { let m = 1e9; for (let i = 0; i < RAILS.length; i += 8) m = Math.min(m, (RAILS[i].x - x) ** 2 + (RAILS[i].z - z) ** 2); return Math.sqrt(m); };
const stem = { hazel: 1, spruce: 0.85, larch: 0.8, willow: 0.85, rowan: 0.5 };
export const clearOfTrees = (x, z, r = 0) => !all.some((t) => Math.hypot(t.x - x, t.z - z) < t.r * (stem[t.kind] || 0.3) + r);
export const HAUNTS = [];
const free = (x, z, R) => !HAUNTS.some((h) => Math.hypot(h.x - x, h.z - z) < h.R + R + 1);
function meadow(x, z, R, steep, garden = 2.8) { // clear, dry and fairly level all the way across
  if (inTea(x, z) || !clearOfTrees(x, z, R)) return false; const y = hAt(x, z); for (let k = 0; k < 9; k++) { const a = k * 0.785, r = k === 8 ? 0 : R, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!open(px, pz, 0.35) || field(dHome, px, pz) < garden || inTea(px, pz) || Math.abs(hAt(px, pz) - y) > R * steep) return false; } return true;
}
function settle(kind, n, R, o = {}) { const { steep = 0.42, lo = 3 + R, hi = 13, extra = () => true, garden } = o; let made = 0; for (let k = 0; k < 9000 && made < n; k++) { const p = RAILS[Math.floor(rnd() * RAILS.length)], a = rnd() * 6.283, q = rr(lo, hi), x = p.x + Math.cos(a) * q, z = p.z + Math.sin(a) * q; if (x < X0 + 9 || x > X0 + W - 9 || z < Z0 + 9 || z > Z0 + D - 9 || !free(x, z, R) || !extra(x, z) || !meadow(x, z, R, steep, garden) || railGap(x, z) < lo || HAUNTS.some((h) => h.kind === kind && Math.hypot(h.x - x, h.z - z) < 26)) continue; HAUNTS.push({ kind, x, z, R, seed: rnd() }); made++; } }
const shade = (x, z, r) => { for (let k = 0; k < 8; k++) if (field(cover, x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r) > 0.3) return true; return false; };
settle('cow', 4, 2.3, { steep: 0.35 }); settle('sheep', 7, 1.9); settle('deer', 6, 1.7, { extra: (x, z) => shade(x, z, 4) }); settle('goat', 4, 1.6, { steep: 0.7, extra: (x, z) => hAt(x, z) > 9 }); settle('marmot', 3, 1.2, { steep: 0.75, hi: 22, extra: (x, z) => hAt(x, z) > 13 }); settle('rabbit', 9, 1.9); settle('bird', 9, 1.1); settle('fox', 5, 1, { extra: (x, z) => shade(x, z, 3) }); settle('hedgehog', 5, 0.6, { garden: 2.6, extra: (x, z) => field(dHome, x, z) < 6 });
{ // squirrels at the foot of big trees
  let n = 0; for (const t of all.filter((q) => ['oak', 'beech', 'pine', 'maple', 'birch'].includes(q.kind)).sort((a, b) => ((a.x * 7.3 + 900) % 1) - ((b.x * 7.3 + 900) % 1))) { if (n > 8) break; const g = railGap(t.x, t.z), a = rnd() * 6.3, x = t.x + Math.cos(a) * (t.r * 0.3 + 0.7), z = t.z + Math.sin(a) * (t.r * 0.3 + 0.7); if (g < 4 || g > 12 || !free(x, z, 0.5) || !meadow(x, z, 0.4, 0.8) || HAUNTS.some((h) => h.kind === 'squirrel' && Math.hypot(h.x - x, h.z - z) < 20)) continue; HAUNTS.push({ kind: 'squirrel', x, z, R: 0.4, seed: rnd() }); n++; } }
{ // hens in the garden, a cat by the door
  const G = HOMES.filter((h) => ['chalet', 'cottage', 'timber', 'farm'].includes(h.type)); G.forEach((h, k) => { if (k % 3 === 0) { const [x, z] = front(h, h.r + 0.72, h.r * 0.55 * (k % 2 ? 1 : -1)); HAUNTS.push({ kind: 'hen', x, z, R: 0.4, seed: rnd(), h }); } else if (k % 3 === 1) { const [x, z] = front(h, h.r + 0.6, 0.72); HAUNTS.push({ kind: 'cat', x, z, R: 0.1, seed: rnd(), h }); } }); }
{ // swans and ducks in the quiet water, away from the boats
  const boats = FLEET.flatMap((f) => Array.from({ length: 60 }, (_, k) => { const p = f.way.getPointAt(k / 60); return [p.x, p.z, f.r]; })); for (const [kind, n, R] of [['swan', 5, 1.5], ['duck', 5, 1.1]]) { let made = 0; for (let k = 0; k < 6000 && made < n; k++) { const x = rr(-46, 54), z = rr(-10, 60), e = lakeEdge(x, z); if (e > -R - 1 || e < -R - 4 || !free(x, z, R) || Math.hypot(x - JETTY.x, z - JETTY.z) < 9 || HAUNTS.some((h) => h.kind === kind && Math.hypot(h.x - x, h.z - z) < 14) || boats.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + R + 0.5)) continue; let ok = true; for (let q = 0; q < 8; q++) if (lakeEdge(x + Math.cos(q * 0.785) * R, z + Math.sin(q * 0.785) * R) > -0.7) ok = false; if (!ok) continue; HAUNTS.push({ kind, x, z, R, seed: rnd() }); made++; } } }
for (const q of QUIET) HAUNTS.push({ kind: 'swan', x: q.x - q.rx * 0.1, z: q.z + q.rz * 0.2, R: 1.6, y: q.y, seed: 0.3 }); // one pair on each quiet lake
// they nibble the grass short
const short = HAUNTS.filter((h) => !['swan', 'duck'].includes(h.kind)), SMALL = ['rabbit', 'hedgehog', 'bird', 'cat', 'hen', 'marmot', 'squirrel'];
export const grazed = (x, z) => { let k = 1; for (const h of short) { const d = Math.hypot(h.x - x, h.z - z); if (d < h.R + 2) k = Math.min(k, (SMALL.includes(h.kind) ? 0.1 : 0.3) + 0.7 * ss(h.R * 0.8, h.R + 1.6, d)); } return k; };

// and few flowers are left in the middle
export const nibbled = (x, z) => short.some((h) => Math.hypot(h.x - x, h.z - z) < h.R * (SMALL.includes(h.kind) ? 0.95 : 0.6) + 0.25);
