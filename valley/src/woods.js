import { X0, Z0, W, D, NX, NZ, DX, DZ, hAt, slope, open, field, dWater, dRail, dPath, dHome, quietEdge } from './land.js';
import { HOMES } from './village.js';
import { BUSHES, inTea } from './tea.js';
import { dice, noise, ss, clamp } from './util.js';
// Where every tree stands. Only numbers here; trees.js draws them.
export const KINDS = ['spruce', 'larch', 'pine', 'birch', 'oak', 'beech', 'willow', 'poplar', 'maple', 'rowan', 'cherry', 'apple', 'hazel', 'tea'];
const SIZE = { spruce: [3.4, 6.4], larch: [3.6, 6], pine: [3.6, 5.6], birch: [3, 4.8], oak: [3.6, 5.4], beech: [3.6, 5.6], willow: [3, 4.4], poplar: [4.6, 6.8], maple: [3, 4.6], rowan: [2.2, 3.2], cherry: [2.2, 3.4], apple: [1.8, 2.5], hazel: [0.7, 1.4], tea: [0.5, 0.6] };
const WIDTH = { spruce: 0.25, larch: 0.24, pine: 0.28, birch: 0.24, oak: 0.44, beech: 0.36, willow: 0.44, poplar: 0.11, maple: 0.36, rowan: 0.33, cherry: 0.44, apple: 0.46, hazel: 0.6, tea: 0.75 };
export const TREES = KINDS.map(() => []), all = [];
const { rnd, rr, pick } = dice(97), CELL = 5, near = new Map();
export function plant(kind, x, z, h = rr(...SIZE[kind]), force) {
  const r = h * WIDTH[kind], gi = Math.floor(x / CELL), gj = Math.floor(z / CELL);
  if (!force && (inTea(x, z) || !open(x, z, 0.3) || field(dRail, x, z) < Math.min(7.6, 3.2 + r) || field(dHome, x, z) < r * 0.75 + 0.3 || field(dPath, x, z) < 0.8 || (kind !== 'hazel' && field(dRail, x, z) < 7.8 && quietEdge(x, z) < 9))) return false;
  if (!force) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const t of near.get((gi + i) * 999 + gj + j) || []) if (Math.hypot(t.x - x, t.z - z) < (t.r + r) * (kind === 'spruce' || kind === 'larch' ? 0.72 : 0.86)) return false;
  const t = { kind, x, z, y: hAt(x, z), h, r, ry: rnd() * 6.3, v: rnd() < 0.5 ? 0 : 1, shade: rr(0.88, 1.1) }; TREES[KINDS.indexOf(kind)].push(t); all.push(t); const q = gi * 999 + gj; near.has(q) ? near.get(q).push(t) : near.set(q, [t]); return true;
}
// tall trees leave homes in the sun, and never hide the chapel
const sunny = (x, z) => HOMES.every((h) => { const d = Math.hypot(h.x - x, h.z - z), f = ((x - h.x) * Math.sin(h.ry) + (z - h.z) * Math.cos(h.ry)) / (d || 1); return d > h.r + 3.2 && !(h.type === 'chapel' && f > 0.72 && d < 26) && !(h.type !== 'chapel' && f > 0.5 && d < 9); });
// what would grow here of its own accord
function native(x, z) {
  const y = hAt(x, z), s = slope(x, z, 1.5), w = field(dWater, x, z), clump = noise(x / 15 + 40, z / 15), mixw = noise(x / 26 + 9, z / 26 + 70);
  if (y > 40 + noise(x / 5, z / 5) * 6 || s > 1.25) return null;
  if (w < 5 && rnd() < 0.3 && noise(x / 9 + 3, z / 9) > 0.48) return pick(['willow', 'willow', 'birch', 'birch', 'hazel']);
  const high = ss(12, 24, y + mixw * 8), want = ss(0.56, 0.74, clump + high * 0.14 + clamp(s) * 0.08 - ss(6, 1, y) * 0.1);
  const line = field(dRail, x, z) < 7.9 ? 0.45 : 1; // keep the view open beside the railway
  if (rnd() > (want * 0.95 + 0.012) * line) return null;
  if (rnd() < high) return pick(mixw > 0.5 ? ['spruce', 'spruce', 'spruce', 'spruce', 'pine'] : ['spruce', 'spruce', 'spruce', 'larch', 'pine']);
  if (want < 0.1) return pick(['oak', 'beech', 'birch', 'rowan', 'maple', 'cherry']);
  return mixw > 0.62 ? pick(['spruce', 'spruce', 'pine', 'larch', 'birch']) : mixw > 0.44 ? pick(['beech', 'beech', 'oak', 'maple', 'birch', 'hazel']) : pick(['birch', 'birch', 'rowan', 'oak', 'beech', 'hazel', 'maple']);
}
for (const [x, z, h] of BUSHES) plant('tea', x, z, h, true);
// orchards and avenues that somebody planted
export const ORCHARDS = [[-58, 47, 4, 3, 'apple'], [-91, 45, 3, 3, 'cherry'], [48, 52, 3, 3, 'cherry']];
for (const [x, z, a, b, k] of ORCHARDS) for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) plant(k, x + (i - (a - 1) / 2) * 3.1 + rr(-0.25, 0.25), z + (j - (b - 1) / 2) * 3.1 + rr(-0.25, 0.25));
for (let k = 0; k < 13; k++) for (const s of [-1, 1]) plant('poplar', -46 - k * 1.9 + s * 0.6, 31.5 + k * 1.05 + s * 2.2);
for (let k = 0; k < 9; k++) plant('cherry', 30 + k * 3.4, 57 + Math.sin(k) * 0.6 - k * 0.7);
const STEP = 2.5; for (let j = 0; j * STEP < D; j++) for (let i = 0; i * STEP < W; i++) { const x = X0 + (i + rnd()) * STEP, z = Z0 + (j + rnd()) * STEP; const k = native(x, z); if (k && (k === 'hazel' || sunny(x, z))) plant(k, x, z); }
// bushes at the edges of things
for (let k = 0; k < 900; k++) { const x = rr(X0 + 5, -X0 - 5), z = rr(Z0 + 5, -Z0 - 5); if (hAt(x, z) < 30 && noise(x / 7 + 20, z / 7) > 0.6) plant('hazel', x, z); }
// soft shade on the grass beneath them
export const cover = new Float32Array((NX + 1) * (NZ + 1)); for (const t of all) { const R = t.r * 1.25, i0 = Math.max(0, Math.ceil((t.x - R - X0) / DX)), i1 = Math.min(NX, Math.floor((t.x + R - X0) / DX)), j0 = Math.max(0, Math.ceil((t.z - R - Z0) / DZ)), j1 = Math.min(NZ, Math.floor((t.z + R - Z0) / DZ)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(X0 + i * DX - t.x, Z0 + j * DZ - t.z) / R, k = j * (NX + 1) + i; cover[k] = Math.max(cover[k], ss(1, 0.35, d)); } }
