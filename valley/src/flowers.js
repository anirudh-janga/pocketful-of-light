import * as THREE from 'three';
import { FLOWERS, petalMats, shapes, bed } from './blooms.js';
import { isle } from './isles/here.js';
import { X0, Z0, NX, hAt, slope, field, dWater, dRail, dPath, dHome, lakeEdge } from './land.js';
import { nibbled } from './haunts.js';
import { GARDEN } from './village.js';
import { inTea } from './tea.js';
import { cover } from './woods.js';
import { C, noise, hash, ss } from './util.js';
export { FLOWERS, WILD } from './blooms.js';
// Where the wild flowers grow. Each kind has its own favourite places. They grow in drifts, so the colours come in waves.
const ID = Object.fromEntries(FLOWERS.map((f, i) => [f.id, i])), S = 8, STEP = 0.36, REACH = 58, NEAR = 15;
const PLANTS = isle.flowers || {}, MEADOW = (PLANTS.meadow || ['daisy', 'buttercup', 'poppy', 'cornflower', 'clover', 'cowslip', 'lupin', 'clock']).map((k) => ID[k]), HIGH = (PLANTS.high || ['gentian', 'edelweiss', 'alpenrose', 'daisy', 'buttercup']).map((k) => ID[k]);
const shadeAt = (x, z) => cover[Math.round((z - Z0) / 0.625) * (NX + 1) + Math.round((x - X0) / 0.625)] || 0;
// which flower, if any, grows on this spot
export function flowerAt(x, z, r, r2) {
  if (isle.flowers === false) return -1;
  const w = field(dWater, x, z); if (w < 0.3 || field(dRail, x, z) < 1.4 || field(dPath, x, z) < 0.62 || field(dHome, x, z) < 0.25) return -1; if (inTea(x, z) || nibbled(x, z)) return -1; if (PLANTS.crop) { const c = PLANTS.crop(x, z, r, r2); if (c !== undefined) return c ? ID[c] : -1; } const y = hAt(x, z); if (y > 41 || slope(x, z) > 1.05) return -1;
  if (w < 2.4 && noise(x / 5 + 7, z / 5) > 0.42) { if (r > 0.42 * ss(2.4, 1, w)) return -1; return lakeEdge(x, z) < 4 || r2 < 0.45 ? (noise(x / 4, z / 4 + 30) > 0.5 ? ID.iris : ID.marigold) : ID.marigold; }
  const sh = shadeAt(x, z); if (sh > 0.12) { const n = noise(x / 7 + 60, z / 7); return n > 0.56 ? (r < 0.62 ? ID.bluebell : -1) : n < 0.36 ? (r < 0.09 ? ID.foxglove : -1) : r < 0.02 ? ID.daisy : -1; }
  const high = y + noise(x / 8, z / 8) * 9 > 14, list = high ? HIGH : MEADOW; let best = 0, k = 0; for (const f of list) { const n = noise(x / 8.5 + f * 31.7, z / 8.5 - f * 17.3) + (noise(x / 2.6 + f * 9, z / 2.6) - 0.5) * 0.24 + (f === ID.edelweiss ? ss(8, 4, field(dRail, x, z)) * 0.16 : 0); if (n > best) { best = n; k = f; } }
  const line = ss(7.5, 2.5, field(dRail, x, z)) * 0.25, want = (ss(0.6, 0.84, best) * 0.8 + 0.04 + line * ss(0.5, 0.75, best)) * (k === ID.lupin || k === ID.alpenrose ? 0.42 : k === ID.clock ? 0.3 : 1); if (r > want) return -1;
  return r2 < 0.1 ? list[Math.floor(r2 * 10 * list.length)] : k;
}
export class Flowers {
  constructor(scene) {
    this.cache = new Map(); this.density = 1; this.count = 0;
    const mats = petalMats(); this.sets = FLOWERS.map((F) => shapes(F).map((b, l) => { const q = bed(b, mats[l], l ? 9000 : 2600); scene.add(q.m); return q; }));
    this.tints = FLOWERS.map((F) => F.tint.map(C));
  }
  square(i, j) { const key = i * 1000 + j; let q = this.cache.get(key); if (q) return q; const by = FLOWERS.map(() => []), n = Math.round(S / STEP); let lo = 1e9, hi = -1e9; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const u = i * n + a, v = j * n + b, x = i * S + (a + hash(u, v)) * STEP, z = j * S + (b + hash(v + 9, u)) * STEP; if (x < X0 + 3 || x > -X0 - 3 || z < Z0 + 3 || z > -Z0 - 3) continue; const r2 = hash(u + 71, v + 3), f = flowerAt(x, z, hash(u, v + 57), r2); if (f < 0) continue; const T = this.tints[f], pal = Math.floor(noise(x / 6 + f, z / 6) * 1.6 * T.length + r2) % T.length, c = T[PLANTS.tint?.(FLOWERS[f].id, x, z) ?? pal], y = hAt(x, z), l = 0.93 + hash(v, u) * 0.12; by[f].push(x, y - 0.01, z, 0.82 + hash(u + 5, v) * 0.5, c.r * l, c.g * l, c.b * l, r2 * 6.283); lo = Math.min(lo, y); hi = Math.max(hi, y); } for (const [x, z, k, r] of GARDEN) if (Math.floor(x / S) === i && Math.floor(z / S) === j) { const f = ID[k], T = this.tints[f], c = T[Math.floor(noise(x / 3, z / 3) * 1.4 * T.length + r * 1.4) % T.length], y = hAt(x, z); by[f].push(x, y - 0.01, z, 0.9 + r * 0.25, c.r, c.g, c.b, r * 6.283); lo = Math.min(lo, y); hi = Math.max(hi, y); } q = { by: by.map((l) => l.length ? new Float32Array(l) : null), lo, hi }; this.cache.set(key, q); if (this.cache.size > 900) this.cache.delete(this.cache.keys().next().value); return q; }
  update(cam) {
    const P = cam.position, F = (this.f ||= new THREE.Frustum()).setFromProjectionMatrix((this.m ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), box = (this.b ||= new THREE.Box3()); for (const s of this.sets) s[0].n = s[1].n = 0; const c = Math.ceil(REACH / S), i0 = Math.floor(P.x / S), j0 = Math.floor(P.z / S), todo = []; this.count = 0;
    for (let j = -c; j <= c; j++) for (let i = -c; i <= c; i++) { const x = (i0 + i) * S, z = (j0 + j) * S, d = Math.hypot(Math.max(x - P.x, 0, P.x - x - S), Math.max(z - P.z, 0, P.z - z - S)); if (d < REACH && x > X0 - S && x < -X0 && z > Z0 - S && z < -Z0) todo.push([d, i0 + i, j0 + j]); } todo.sort((a, b) => a[0] - b[0]); let made = 0;
    for (const [d, i, j] of todo) { const old = this.cache.has(i * 1000 + j); if (!old && made > 5 && !this.hurry) continue; if (!old) made++; const q = this.square(i, j); if (q.lo > q.hi) continue; box.min.set(i * S, q.lo - 0.2, j * S); box.max.set(i * S + S, q.hi + 1, j * S + S); if (!F.intersectsBox(box)) continue; const far = Math.hypot(Math.max(Math.abs(i * S - P.x), Math.abs(i * S + S - P.x)), Math.max(Math.abs(j * S - P.z), Math.abs(j * S + S - P.z)), 6); for (const l of [0, 1]) { if (l ? far < 10 : d > NEAR) continue; const keep = Math.sqrt(this.density); // the same for every square, so none is dropped as you come or go
 q.by.forEach((a, f) => { if (!a) return; const s = this.sets[f][l], n = Math.min(s.max - s.n, Math.ceil((a.length / 8) * keep)); if (n <= 0) return; s.buf.array.set(n * 8 < a.length ? a.subarray(0, n * 8) : a, s.n * 8); s.n += n; if (l) this.count += n; }); } }
    this.sets.forEach((s) => s.forEach((q) => { q.g.instanceCount = q.n; q.m.visible = q.n > 0; if (q.n) { q.buf.clearUpdateRanges(); q.buf.addUpdateRange(0, q.n * 8); q.buf.needsUpdate = true; } }));
  }
}
