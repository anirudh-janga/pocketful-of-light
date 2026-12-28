import * as THREE from 'three';
import { BALL } from '../solid.js';
import { noise } from '../util.js';
import { T, rr, pick } from './house.js';
// Rock laid down in layers and worn by the weather: sea stacks, arches and crags.
// wide(y) and deep(y) are half sizes at each height; hole(y) gives [middle, half width] of an opening.
const N = 26;
// one worn outline at height y. The same place always wears the same way, so layers meet without ledges
const outline = (cx, W, D, y, seed) => Array.from({ length: N + 1 }, (_, i) => { const a = ((i % N) / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), crack = noise(c * 2.6 + seed, s * 2.6 + y * 0.22 + 9) - 0.5, chip = noise(c * 6 + seed * 2, s * 6 + y * 1.1) - 0.5, k = 1 + crack * 0.62 + chip * 0.2; return [cx + Math.sign(c) * Math.abs(c) ** 0.8 * W * k, y, Math.sign(s) * Math.abs(s) ** 0.8 * D * k]; });
const band = (lo, hi) => { const p = []; for (let i = 0; i < N; i++) for (const v of [lo[i], hi[i], lo[i + 1], lo[i + 1], hi[i], hi[i + 1]]) p.push(...v); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
const lid = (ring, y, up = 1) => { const p = []; let x = 0, z = 0; for (let i = 0; i < N; i++) { x += ring[i][0] / N; z += ring[i][2] / N; } for (let i = 0; i < N; i++) { const a = ring[i], b = ring[i + 1]; p.push(x, y + 0.12 * up, z, ...(up > 0 ? [b, a] : [a, b]).flat()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
export function strata(q, { h, wide, deep, hole, lean = 0, tones, turf, seed = 3, y0 = -2.6, step = 0.4 }) {
  const parts = (y) => { const Y = Math.max(0, y), W = wide(Y), D = deep(Y), x = lean * Y, o = hole?.(Y); if (!o) return [[x, W, D]]; const l = (o[0] - o[1] + W) / 2, e = (W - o[0] - o[1]) / 2; return [[x - W + l, l, D], [x + W - e, e, D]]; }, ring = ([x, W, D], y, k) => outline(x, W, D, y, seed + k * 5);
  for (let y = y0, k = 0; y < h - 0.01; y += step, k++) { const a = parts(y), top = Math.min(h, y + step), b = parts(top), c = tones[(k + (noise(k * 0.9, seed) > 0.6 ? 1 : 0)) % tones.length]; a.forEach((p, i) => { const same = b.length === a.length ? b[i] : p; q.put(band(ring(p, y, a.length > 1 ? i + 1 : 0), ring(same, top, a.length > 1 ? i + 1 : 0)), c, T(0, 0, 0)); }); if (hole && a.length > b.length) q.put(lid(ring(b[0], top, 0), top, -1), tones[1], T(0, 0, 0)); }
  const t = ring(parts(h)[0], h, 0); q.put(lid(t, h), turf ? '#8db255' : tones[0], T(0, 0, 0));
  if (turf) { let mx = 0; for (let i = 0; i < N; i++) mx += t[i][0] / N; const W = wide(h), D = deep(h), n = Math.round(W * D * 11) + 12; for (let k = 0; k < n; k++) { const i = Math.floor(rr(0, N)), r = Math.sqrt(rr(0, 1)); q.put(BALL, pick(['#7fae4c', '#93bd5a', '#6f9f45', '#a5c468']), T(mx + (t[i][0] - mx) * r, h + 0.04 - (r > 0.9 ? 0.08 : 0), t[i][2] * r, 0, i, 0, rr(0.24, 0.44), rr(0.1, 0.22), rr(0.24, 0.44))); } }
}
