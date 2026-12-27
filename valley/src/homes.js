import { pickets, smokes, ivy } from './chalet.js';
import { Solid, M, BOX, CYL, CONE, STONE } from './solid.js';
import { HOMES, FENCES, STATION, front } from './village.js';
import { railAt } from './track.js';
import { bridges, hAt } from './land.js';
import { Cards } from './cards.js';
import { C, mix, hash } from './util.js';
import { rr } from './lib/house.js';
import { isle } from './isles/here.js';
// Draws every building, and the small things round it: fences, washing, the
// station platform, footbridges, ivy and chimney smoke. The buildings
// themselves are drawn by the place they belong to.
const PI = Math.PI;
export function buildHomes(scene) {
  const S = new Solid(); smokes.length = ivy.length = 0; for (const h of HOMES) isle.buildings[h.type].draw(S, h);
  for (const { h, pts } of FENCES) pickets(S, pts, hAt, [...front(h, h.r + 1.9), 0.75]);
  // little things that show somebody lives here
  const prop = (h, d, s) => { const [x, z] = front(h, d, s); return [x, hAt(x, z), z]; };
  HOMES.forEach((h, i) => { if (!isle.lived.includes(h.type)) return; const k = i % 4; if (k === 0) { const a = prop(h, -h.r - 1.2, -1.1), b = prop(h, -h.r - 1.2, 1.1); for (const p of [a, b]) S.put(CYL, '#8a5b35', M(p[0], p[1] + 0.5, p[2], 0, 0.035, 1.1, 0.035)); const ry = -Math.atan2(b[2] - a[2], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[2] - a[2]); S.put(BOX, '#e9dfc6', M((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1, (a[2] + b[2]) / 2, ry, L, 0.015, 0.015)); for (let q = 0; q < 5; q++) { const t = (q + 0.8) / 5.6; S.put(BOX, ['#ffffff', '#f2c3b5', '#a8c6dd', '#fff3d0', '#e88a7a'][q], M(mix(a[0], b[0], t), mix(a[1], b[1], t) + 0.8, mix(a[2], b[2], t), ry, 0.27, 0.36, 0.02, 0.12)); } }
    if (k === 1) for (let q = 0; q < 3; q++) { const [x, y, z] = prop(h, 0.4 - q * 0.6, h.r + 0.75); for (let r = 0; r < 4; r++) S.put(CYL, r % 2 ? '#d9b45c' : '#e6c673', M(x, y + 0.12 + r * 0.1, z, 0, 0.2 - r * r * 0.012, 0.1, 0.2 - r * r * 0.012)); S.put(BOX, '#6d4a35', M(x, y + 0.03, z, h.ry, 0.42, 0.06, 0.42)); }
    if (k === 2) { const [x, y, z] = prop(h, 1.2, h.r + 1.7); for (let r = 0; r < 10; r++) S.put(STONE, r % 2 ? '#b8aa97' : '#a39584', M(x + Math.cos(r * 0.628) * 0.34, y + 0.2, z + Math.sin(r * 0.628) * 0.34, r, 0.13, 0.24, 0.11)); for (const s of [-1, 1]) S.put(BOX, '#7a5238', M(x + s * 0.36, y + 0.7, z, 0, 0.06, 1, 0.06)); for (const s of [-1, 1]) S.put(BOX, '#a8573f', M(x, y + 1.26, z + s * 0.17, 0, 0.95, 0.05, 0.42, s * 0.6)); S.put(CYL, '#8a5b35', M(x, y + 0.98, z, 0, 0.05, 0.7, 0.05, 0, PI / 2)); }
    if (k === 3) { const [x, y, z] = prop(h, 0, -h.r - 0.5); for (let r = 0; r < 4; r++) for (let c = 0; c < 9 - r; c++) { const u = (c - 4 + r / 2) * 0.13; S.put(CYL, c % 3 ? '#c99a62' : '#b98650', M(x + Math.sin(h.ry) * u, y + 0.08 + r * 0.12, z + Math.cos(h.ry) * u, h.ry, 0.065, 0.4, 0.065, 0, PI / 2)); } } });
  // the station platform follows the curve of the rails
  if (isle.platform !== false) { const Q = { deck: '#cbbca3', edge: '#e8dcc4', post: '#3f5b48', ...isle.platform }, p = {}, q = {}; for (let s = STATION - 13; s < STATION + 0.6; s += 0.5) { railAt(s, p); railAt(s + 0.5, q); const a = -Math.atan2(q.z - p.z, q.x - p.x), side = 1, nx = Math.sin(a) * side, nz = Math.cos(a) * side; S.put(BOX, Q.deck, M(p.x + nx * 1.5, p.y - 0.12, p.z + nz * 1.5, a, 0.54, 0.7, 1.5)); S.put(BOX, Q.edge, M(p.x + nx * 0.8, p.y + 0.24, p.z + nz * 0.8, a, 0.54, 0.05, 0.16)); if (Math.round(s * 2) % 10 === 0) { const x = p.x + nx * 2.0, z = p.z + nz * 2.0; S.put(CYL, Q.post, M(x, p.y + 0.85, z, 0, 0.03, 1.3, 0.03)); S.put(BOX, '#88a', M(x, p.y + 1.55, z, a, 0.14, 0.2, 0.14), true); S.put(CONE, Q.post, M(x, p.y + 1.71, z, 0, 0.14, 0.12, 0.14)); } } }
  // footbridges over the streams
  for (const b of bridges) { const L = Math.hypot(b.b[0] - b.a[0], b.b[2] - b.a[2]), ry = -Math.atan2(b.b[2] - b.a[2], b.b[0] - b.a[0]), n = Math.round(L / 0.2), P = (t) => [mix(b.a[0], b.b[0], t), mix(b.a[1], b.b[1], t) + Math.sin(t * PI) * b.rise + 0.09, mix(b.a[2], b.b[2], t)]; for (let k = 0; k <= n; k++) { const [x, y, z] = P(k / n); S.put(BOX, k % 2 ? '#a9835a' : '#9c774f', M(x, y, z, ry, L / n - 0.02, 0.06, 1.2)); if (k % 4 === 0) for (const s of [-1, 1]) { const px = x + Math.sin(ry) * 0.58 * s, pz = z + Math.cos(ry) * 0.58 * s; S.put(BOX, '#7d5a3a', M(px, y + 0.26, pz, ry, 0.07, 0.56, 0.07)); if (k + 4 <= n) { const [x2, y2, z2] = P((k + 4) / n), l = Math.hypot(x2 - x, y2 - y, z2 - z); S.put(BOX, '#8a6542', M((x + x2) / 2 + Math.sin(ry) * 0.58 * s, (y + y2) / 2 + 0.5, (z + z2) / 2 + Math.cos(ry) * 0.58 * s, ry, l + 0.05, 0.06, 0.07, 0, Math.atan2(y2 - y, Math.hypot(x2 - x, z2 - z)))); } } } }
  const mesh = S.mesh(); scene.add(mesh);
  { const L = new Cards(0), B = new Cards(3); for (const [p, n, fl, col] of ivy) { L.add(p.x, p.y, p.z, rr(0.09, 0.15), [n.x, n.y + 0.2, n.z], C('#6a9440').multiplyScalar(rr(0.85, 1.15))); if (fl) B.add(p.x + n.x * 0.05, p.y, p.z + n.z * 0.05, rr(0.07, 0.1), [n.x, n.y + 0.3, n.z], C(col || '#f2a6b8')); } if (L.d.length) scene.add(L.build()); if (B.d.length) scene.add(B.build()); }
  // chimney smoke
  const smoke = new Cards(2, true, smokes.length * 8); scene.add(smoke.build()); smoke.mesh.geometry.instanceCount = smokes.length * 8;
  return { mesh, update(t) { let n = 0; smokes.forEach((p, i) => { for (let k = 0; k < 8; k++) { const a = (t * 0.085 + k / 8 + hash(i, 3)) % 1, w = Math.sin(t * 0.5 + i + a * 5) * 0.16 * a; const z = p.small ? 0.16 : 1; if (z < 1) { smoke.buf.array.set([p.x + w * 0.3, p.y + a * 0.5, p.z + w * 0.3, 0.025 + a * 0.07, hash(k, i) - 0.5, 0.6, hash(i, k) - 0.5, k * 2 + a, 1, 1, 1, Math.min(1, a * 8) * (1 - a) * 0.5], n++ * 12); continue; } smoke.buf.array.set([p.x + a * a * 1.6 + w, p.y + a * 2.5, p.z + a * a * 0.7 + w, 0.1 + a * 0.42, hash(k, i) - 0.5, 0.6, hash(i, k) - 0.5, k * 2 + a, 0.97, 0.95, 0.93, Math.min(1, a * 8) * (1 - a) * 0.55], n++ * 12); } }); smoke.buf.needsUpdate = true; } };
}
