import * as THREE from 'three';
import { clamp, ss, mix } from './util.js';
import { isle } from './isles/here.js';
import { stillWaters } from './lib/landforms.js';
import { setGround } from './solid.js';
// Turns a place's description (isles/) into land: heights, water, the bed of the
// railway and the paths. One unit is about three metres; +x is east, +z is
// south. The lake or sea lies at height 0 and everything else rises from it.
export const X0 = -150, Z0 = -125, W = 300, D = 250, NX = 480, NZ = 400, DX = W / NX, DZ = D / NZ;
const N = (NX + 1) * (NZ + 1);

// ---- water. RUNS flow downhill; each point becomes x, z and the height of the surface there.
export const TARN = isle.tarn, RUNS = isle.runs || [], QUIET = isle.lakes || [];
for (const r of RUNS) {
  const c = new THREE.CatmullRomCurve3(r.pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.round(c.getLength() / 0.35), P = c.getPoints(n), seg = r.pts.length - 1; let low = 1e9;
  r.path = P.map((p, i) => { const t = (i / n) * seg, k = Math.min(seg - 1, Math.floor(t)), y = Math.min(low, mix(r.pts[k][2], r.pts[k + 1][2], t - k)); low = y; return { x: p.x + Math.sin(i * 0.05) * 0.5, z: p.z + Math.cos(i * 0.043) * 0.5, y }; });
}
export const lakeEdge = isle.edge; // below 0 is lake or sea
const tarnEdge = isle.tarnEdge || (() => 99);
// lakes on land, and how near they are. Dark ones are kept free of lamps and homes: at night only the moon finds them
export const quietAt = stillWaters(QUIET), quietEdge = (x, z) => quietAt(x, z).e;
const dark = stillWaters(QUIET.filter((q) => !q.lively));
export const darkEdge = (x, z) => dark(x, z).e;

// standing water nearest to a spot: how far inside it (below 0 is inside), and its level
export const standing = (x, z) => { let e = lakeEdge(x, z), y = 0; const t = tarnEdge(x, z), q = quietAt(x, z); if (TARN && t < e) { e = t; y = TARN.y; } if (QUIET.length && q.e < e) { e = q.e; y = q.y; } return { e, y }; };
export const SHORE = 0.8; // a lake's sheet of water ends this far past its edge, out of sight under the bank
export { tarnEdge };
// a stream that stops at the shore is led on into the lake, so no bar of land is left across its mouth
for (const r of RUNS) for (const end of [true, false]) {
  const P = r.path, last = end ? P[P.length - 1] : P[0]; let { x, z } = last, s = standing(x, z); if (s.e > 5 || s.e < -2 || Math.abs(s.y - last.y) > 0.8) continue;
  for (let k = 0; k < 30 && s.e > -2; k++) { const gx = standing(x + 0.4, z).e - standing(x - 0.4, z).e, gz = standing(x, z + 0.4).e - standing(x, z - 0.4).e, l = Math.hypot(gx, gz) || 1; x -= (gx / l) * 0.35; z -= (gz / l) * 0.35; s = standing(x, z); P[end ? 'push' : 'unshift']({ x, z, y: last.y }); }
}

// ---- the railway: a ring round the place
export const rail = new THREE.CatmullRomCurve3(isle.rail.map((p) => new THREE.Vector3(...p)), true, 'centripetal'); rail.arcLengthDivisions = 1200;
export const RAIL_LENGTH = rail.getLength(), RAILS = rail.getSpacedPoints(1600); RAILS.pop();


export const base = isle.base; // the lie of the land before anybody built on it

// ---- baked grids: height, and how far each spot is from water, path, rail and buildings
export const H = new Float32Array(N), FAR = 8, dRail = new Float32Array(N).fill(FAR), dPath = new Float32Array(N).fill(FAR), dHome = new Float32Array(N).fill(FAR), dWater = new Float32Array(N).fill(FAR);
const at = (i, j) => j * (NX + 1) + i;
export function stamp(x, z, R, f) { const i0 = Math.max(0, Math.ceil((x - R - X0) / DX)), i1 = Math.min(NX, Math.floor((x + R - X0) / DX)), j0 = Math.max(0, Math.ceil((z - R - Z0) / DZ)), j1 = Math.min(NZ, Math.floor((z + R - Z0) / DZ)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(X0 + i * DX - x, Z0 + j * DZ - z); if (d <= R) f(at(i, j), d); } }
export const field = (A, x, z) => { const u = clamp((x - X0) / DX, 0, NX - 0.001), v = clamp((z - Z0) / DZ, 0, NZ - 0.001), i = u | 0, j = v | 0, a = u - i, b = v - j; return mix(mix(A[at(i, j)], A[at(i + 1, j)], a), mix(A[at(i, j + 1)], A[at(i + 1, j + 1)], a), b); };
// exactly the height of the drawn triangles
export const hAt = (x, z) => { const u = clamp((x - X0) / DX, 0, NX - 0.001), v = clamp((z - Z0) / DZ, 0, NZ - 0.001), i = u | 0, j = v | 0, a = u - i, b = v - j, p = H[at(i, j)], q = H[at(i + 1, j)], r = H[at(i, j + 1)], s = H[at(i + 1, j + 1)]; return a + b < 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b); };
export const slope = (x, z, d = 0.6) => Math.hypot(hAt(x + d, z) - hAt(x - d, z), hAt(x, z + d) - hAt(x, z - d)) / (2 * d);

for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = X0 + i * DX, z = Z0 + j * DZ, k = at(i, j); H[k] = base(x, z); const e = tarnEdge(x, z); if (e < 6) H[k] = e < 0 ? TARN.y - 0.3 - 2.2 * ss(0, -7, e) : mix(TARN.y + 0.18, H[k], ss(0, 6, e)); const q = quietAt(x, z); if (q.e < 5) H[k] = q.e < 0 ? q.y - 0.01 - 0.3 * ss(0, -1.2, q.e) - 2 * ss(-0.5, -5, q.e) : mix(q.y - 0.04, H[k], ss(-0.6, 4.4, q.e)); dWater[k] = Math.min(FAR, Math.max(0, Math.min(lakeEdge(x, z), e, q.e))); }
// level ground for anything built: x, z, radius, height (or the ground's own)
export const pads = [];
export function pad(x, z, R, y = hAt(x, z), soft = 4) { pads.push([x, z, R, y]); stamp(x, z, R + soft, (k, d) => { H[k] = mix(H[k], y, (1 - ss(R, R + soft, d)) * ss(0.4, 1.3, dWater[k])); }); return y; }
for (const r of RUNS) { const best = new Map(), w = r.w; for (const p of r.path) stamp(p.x, p.z, w + 6, (k, d) => { const b = best.get(k); if (!b || d < b[0]) best.set(k, [d, p.y]); }); for (const [k, [d, y]] of best) { const bed = H[k], s = standing(X0 + (k % (NX + 1)) * DX, Z0 + Math.floor(k / (NX + 1)) * DZ); H[k] = d < w + 0.4 ? mix(y - 0.75, y + 0.22, ss(w * 0.55, w + 0.4, d)) : mix(y + 0.22, H[k], ss(w + 0.4, w + 6, d)); if (s.e < 1) H[k] = mix(H[k], Math.min(H[k], bed), ss(1, -0.4, s.e)); dWater[k] = Math.min(dWater[k], Math.max(0, d - w)); } }
// the bed of the railway: cuttings and banks, but bridges over anything deep
export const TUNNEL = [];
{ const best = new Map(); RAILS.forEach((p, i) => { p.deep = hAt(p.x, p.z) - p.y; p.i = i; }); let a = -1, b = -1; RAILS.forEach((p, i) => { if (p.deep > 3.6 && isle.under(p)) { if (a < 0) a = i; b = i; } }); TUNNEL.push(a, b);
  RAILS.forEach((p, i) => { p.tunnel = i > a && i < b; p.gap = p.y - hAt(p.x, p.z); stamp(p.x, p.z, 8, (k, d) => { const q = best.get(k); if (!q || d < q[0]) best.set(k, [d, p.y, p.tunnel]); }); stamp(p.x, p.z, 7.9, (k, d) => { if (!p.tunnel) dRail[k] = Math.min(dRail[k], d); }); });
  for (const [k, [d, y, under]] of best) { if (under) { if (H[k] > y + 0.6) dRail[k] = Math.max(dRail[k], 2.4); continue; } const t = y - 0.34, fill = H[k] > t ? 1 : ss(2.7, 1.6, t - H[k]); H[k] = mix(H[k], t, fill * (1 - ss(1.5, 7.5, d))); if (Math.abs(y - 0.34 - H[k]) > 0.6 && d < 2.4) dRail[k] = Math.max(dRail[k], 2.4); } }

// ---- footpaths
export const PATHS = isle.paths || [];
export const bridges = [];
for (const p of PATHS) {
  const c = new THREE.CatmullRomCurve3(p.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), !!p.loop, 'centripetal'); p.line = c.getSpacedPoints(Math.round(c.getLength() / 0.4)); let from = -1;
  p.line.forEach((q, i) => { stamp(q.x, q.z, 7.9, (k, d) => { dPath[k] = Math.min(dPath[k], d); }); const wet = field(dWater, q.x, q.z) < 0.35 && lakeEdge(q.x, q.z) > 1; if (wet && from < 0) from = i; if (!wet && from >= 0) { const a = p.line[Math.max(0, from - 2)], b = p.line[Math.min(p.line.length - 1, i + 2)]; bridges.push({ a: [a.x, hAt(a.x, a.z), a.z], b: [b.x, hAt(b.x, b.z), b.z], rise: Math.min(0.7, Math.hypot(a.x - b.x, a.z - b.z) * 0.09) }); from = -1; } });
}
// where the path crosses a slope, tread it a little flatter
{ const best = new Map(); for (const p of PATHS) for (const q of p.line) { const y = hAt(q.x, q.z); if (field(dWater, q.x, q.z) < 1 || field(dRail, q.x, q.z) < 2) continue; stamp(q.x, q.z, 2.2, (k, d) => { const b = best.get(k); if (!b || d < b[0]) best.set(k, [d, y]); }); } for (const [k, [d, y]] of best) if (dWater[k] > 0.6 && dRail[k] > 2) H[k] = mix(y, H[k], ss(0.5, 2.2, d)); }

// anything solid you walk round: x, z, radius. And decks you walk on.
export const solids = [], decks = [];
for (const b of bridges) decks.push({ ...b, w: 0.62 });
export function deckAt(x, z) { let y = -99; for (const d of decks) { const ax = d.b[0] - d.a[0], az = d.b[2] - d.a[2], L2 = ax * ax + az * az, t = ((x - d.a[0]) * ax + (z - d.a[2]) * az) / L2; if (t < -0.02 || t > 1.02) continue; if (Math.abs((x - d.a[0]) * az - (z - d.a[2]) * ax) / Math.sqrt(L2) > d.w) continue; y = Math.max(y, mix(d.a[1], d.b[1], t) + Math.sin(clamp(t) * Math.PI) * d.rise + 0.12); } return y; }
export const waterAt = (x, z) => { if (lakeEdge(x, z) < 1) return 0; if (tarnEdge(x, z) < 0.5) return TARN.y; { const q = quietAt(x, z); if (q.e < 0.5) return q.y; } let d = 1.5, y = -99; for (const r of RUNS) for (let i = 0; i < r.path.length; i += 2) { const p = r.path[i], q = Math.hypot(p.x - x, p.z - z) - r.w; if (q < d) { d = q; y = p.y; } } return y; };
// can you stand here? (shallows are fine)
export function footing(x, z) { if (x < X0 + 6 || x > X0 + W - 6 || z < Z0 + 6 || z > Z0 + D - 6) return null; const g = hAt(x, z), k = deckAt(x, z); if (k > g - 0.3) return k; if (field(dWater, x, z) < 0.6) { const w = waterAt(x, z); if (g < w - 0.28) return null; } return g; }
// free ground for planting and building
export const open = (x, z, r = 0) => field(dWater, x, z) > 0.5 + r && field(dPath, x, z) > 0.55 + r && field(dRail, x, z) > 1.5 + r && field(dHome, x, z) > 0.2 + r && !solids.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r);
export const home = (x, z, R) => stamp(x, z, R + 7.9, (k, d) => { dHome[k] = Math.min(dHome[k], Math.max(0, d - R)); });

// a trodden way from somewhere to somewhere
export const trail = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35); for (let k = 0; k <= n; k++) stamp(mix(ax, bx, k / n), mix(az, bz, k / n), 7.9, (q, d) => { dPath[q] = Math.min(dPath[q], d + 0.12); }); };

// ---- where to go
export const PLACES = isle.spots;
setGround(hAt);
