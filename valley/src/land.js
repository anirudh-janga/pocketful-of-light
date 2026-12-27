import * as THREE from 'three';
import { clamp, ss, mix, noise, fbm } from './util.js';
// The shape of the valley. One unit is about three metres; +x is east, +z is
// south. The lake lies at height 0 and everything else rises from it.
export const X0 = -150, Z0 = -125, W = 300, D = 250, NX = 480, NZ = 400, DX = W / NX, DZ = D / NZ;
const N = (NX + 1) * (NZ + 1);

// ---- water. Each point is x, z and the height of the surface there.
export const TARN = { x: -112, z: 6, rx: 12, rz: 9, y: 19 };
export const RUNS = [
  { name: 'river', w: 2.7, pts: [[-66, -150, 9.4], [-52, -112, 6.6], [-36, -88, 4.6], [-34, -66, 3.2], [-17, -49, 2.0], [-20, -30, 1.1], [-9, -14, 0.35], [-5, 0, -0.04], [-4, 6, -0.05]] },
  { name: 'fall', w: 1.05, pts: [[116, -118, 30], [99, -94, 26.6], [84, -78, 24.6], [79, -71.4, 23.9], [77, -68.6, 11.6], [66, -56, 9.2], [60, -40, 5.6], [47, -26, 3.4], [38, -12, 1.1], [35, -2, -0.04], [34, 4, -0.05]] },
  { name: 'mill', w: 0.9, pts: [[-104, 7, 18.98], [-99, 9, 18.6], [-92, 14, 15], [-82, 14, 10.6], [-70, 20, 5.6], [-60, 19, 2.6], [-50, 21, 0.6], [-43, 22, -0.04], [-38, 22, -0.05]] },
];
for (const r of RUNS) {
  const c = new THREE.CatmullRomCurve3(r.pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.round(c.getLength() / 0.35), P = c.getPoints(n), seg = r.pts.length - 1; let low = 1e9;
  r.path = P.map((p, i) => { const t = (i / n) * seg, k = Math.min(seg - 1, Math.floor(t)), y = Math.min(low, mix(r.pts[k][2], r.pts[k + 1][2], t - k)); low = y; return { x: p.x + Math.sin(i * 0.05) * 0.5, z: p.z + Math.cos(i * 0.043) * 0.5, y }; });
}
export const lakeEdge = (x, z) => (Math.hypot((x - 5) / 50, (z - 22) / 28) - 1 + (fbm(x / 25 + 4, z / 25 + 1) - 0.47) * 0.95) * 34; // below 0 is lake
const tarnEdge = (x, z) => (Math.hypot((x - TARN.x) / TARN.rx, (z - TARN.z) / TARN.rz) - 1 + (fbm(x / 6, z / 6) - 0.47) * 0.3) * 10;

// two quiet lakes beside the line: no boats, no homes, no lamps. At night only the moon finds them
export const QUIET = [{ x: 22, z: -55, rx: 15, rz: 9.5, y: 8.1 }, { x: -76, z: -25, rx: 10.5, rz: 11.5, y: 7.1 }];
const qEdge = (q, x, z) => (Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz) - 1 + (fbm(x / 9 + 31, z / 9) - 0.47) * 0.45) * 10;
export const quietAt = (x, z) => { let e = 1e9, l = QUIET[0]; for (const q of QUIET) { const d = Math.abs(x - q.x) > 60 || Math.abs(z - q.z) > 60 ? 99 : qEdge(q, x, z); if (d < e) { e = d; l = q; } } return { e, y: l.y }; };
export const quietEdge = (x, z) => quietAt(x, z).e;

// ---- the railway: a ring round the valley
const RP = [[-64, 7.4, 8], [-62, 6.8, 30], [-52, 5.6, 52], [-20, 4.7, 66], [20, 4.7, 69], [56, 5.3, 62], [76, 6.1, 44], [82, 7, 18], [72, 8, -10], [46, 8.9, -30], [14, 9.3, -40], [-18, 9.3, -42], [-46, 8.7, -32], [-60, 7.9, -12]];
export const rail = new THREE.CatmullRomCurve3(RP.map((p) => new THREE.Vector3(...p)), true, 'centripetal'); rail.arcLengthDivisions = 1200;
export const RAIL_LENGTH = rail.getLength(), RAILS = rail.getSpacedPoints(1600); RAILS.pop();

// ---- hills and mountains, everywhere
const ridge = (x, z) => { let a = 1, f = 1 / 74, y = 0, n = 0, k = 1; for (let o = 0; o < 6; o++) { let q = 1 - Math.abs(noise(x * f + 13 + o * 7, z * f + 5) * 2 - 1); q = Math.pow(q, 1.35) * k; y += q * a; n += a; k = clamp(q * 1.6, 0.25, 1); a *= 0.5; f *= 2.1; } return y / n; };
export function base(x, z) {
  const e = lakeEdge(x, z);
  if (e < 0) return -3.4 * ss(0, -15, e) - 0.35 * ss(0, -1.5, e);
  // the river's valley runs north from the lake, so hills stand back from it
  const t = clamp((-8 - z) / 117), ax = mix(-12, -58, t) + Math.sin(z / 16) * 7, open = z < 4 ? mix(1, ss(9, 46, Math.abs(x - ax)), ss(4, -18, z)) : 1, floor = t * 6.5 * (1 - open);
  let h = 1.5 * ss(0, 8, e) + floor + (0.55 + 0.45 * open) * (fbm(x / 24 + 3, z / 24, 3) - 0.42) * 7.5 * ss(4, 26, e) + open * ss(7, 82, e) * (15 + 16 * fbm(x / 48 + 9, z / 48));
  h = Math.max(h, 0.3 * ss(0, 3, e));
  { const b = Math.hypot((x - 100) / 38, (z - 19 + (x - 90) * 0.15) / (17 + noise(x / 8, z / 8) * 4)); h += 19 * ss(1, 0.35, b); } // the hill the tunnel goes through
  { const u = (x - 78) * 0.6 + (z + 70) * -0.8, v = Math.abs((x - 78) * 0.8 + (z + 70) * 0.6), k = ss(46, 24, Math.hypot(u, v)); h = mix(h, 11 + u * 0.16 + (fbm(x / 9, z / 9) - 0.47) * 3 + 12.5 * ss(-0.9, 0.9, u + (noise(x / 3, z / 3) - 0.5) * 1.6), k); } // the cliff
  { const k = ss(26, 12, tarnEdge(x, z) + 2); h = mix(h, TARN.y + 0.9 + ss(2, 20, tarnEdge(x, z)) * 4, k * 0.95); }
  { const q = QUIET[0], e = Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz) * 10 - 10, w = ss(95, 55, e) * ss(q.z + 6, q.z - 8, z) * ss(52, 36, x); if (w > 0) h = mix(h, Math.min(h, q.y + 1.6 + Math.max(0, e) * 0.13 + (fbm(x / 11, z / 11) - 0.45) * 2.4), w); } // open sky to the north, for the moon
  { const q = quietAt(x, z); if (q.e < 17) h = mix(h, q.y + 0.7 + ss(1.5, 16, q.e) * 3.4, ss(17, 7, q.e) * 0.96); }
  // the great ring of mountains, a little lower where the sun rises and sets
  const r = Math.hypot(x / 150, z / 125), m = ss(0.86, 2.5, r), gap = 1 - 0.42 * Math.exp(-((z + 10) ** 2) / 5200) * ss(120, 200, Math.abs(x));
  return m > 0 ? h * (1 - m * 0.5) + m * gap * (42 + 122 * ridge(x, z)) : h;
}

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
for (const r of RUNS) { const best = new Map(), w = r.w; for (const p of r.path) stamp(p.x, p.z, w + 6, (k, d) => { const b = best.get(k); if (!b || d < b[0]) best.set(k, [d, p.y]); }); for (const [k, [d, y]] of best) { H[k] = d < w + 0.4 ? mix(y - 0.75, y + 0.22, ss(w * 0.55, w + 0.4, d)) : mix(y + 0.22, H[k], ss(w + 0.4, w + 6, d)); dWater[k] = Math.min(dWater[k], Math.max(0, d - w)); } }
// the bed of the railway: cuttings and banks, but bridges over anything deep
export const TUNNEL = [];
{ const best = new Map(); RAILS.forEach((p, i) => { p.deep = hAt(p.x, p.z) - p.y; p.i = i; }); let a = -1, b = -1; RAILS.forEach((p, i) => { if (p.deep > 3.6 && p.x > 70) { if (a < 0) a = i; b = i; } }); TUNNEL.push(a, b);
  RAILS.forEach((p, i) => { p.tunnel = i > a && i < b; p.gap = p.y - hAt(p.x, p.z); stamp(p.x, p.z, 8, (k, d) => { const q = best.get(k); if (!q || d < q[0]) best.set(k, [d, p.y, p.tunnel]); }); stamp(p.x, p.z, 7.9, (k, d) => { if (!p.tunnel) dRail[k] = Math.min(dRail[k], d); }); });
  for (const [k, [d, y, under]] of best) { if (under) { if (H[k] > y + 0.6) dRail[k] = Math.max(dRail[k], 2.4); continue; } const t = y - 0.34, fill = H[k] > t ? 1 : ss(2.7, 1.6, t - H[k]); H[k] = mix(H[k], t, fill * (1 - ss(1.5, 7.5, d))); if (Math.abs(y - 0.34 - H[k]) > 0.6 && d < 2.4) dRail[k] = Math.max(dRail[k], 2.4); } }

// ---- footpaths
const ringPath = []; for (let k = 0; k < 90; k++) { const a = (k / 90) * Math.PI * 2; let lo = 10, hi = 90; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; lakeEdge(5 + Math.cos(a) * m, 22 + Math.sin(a) * m * 0.72) < 4.2 ? (lo = m) : (hi = m); } ringPath.push([5 + Math.cos(a) * lo, 22 + Math.sin(a) * lo * 0.72]); }
export const PATHS = [
  { loop: true, pts: ringPath },
  { pts: [[-46, 34], [-55, 38], [-63, 45], [-72, 44], [-80, 38], [-86, 30], [-90, 22], [-97, 16], [-101, 14]] }, // up through the village to the tarn
  { pts: [[-72, 44], [-80, 52], [-88, 58], [-92, 68]] },
  { pts: [[-80, 38], [-90, 40], [-98, 36]] },
  { pts: [[42, -8], [50, -18], [52, -30], [54, -42], [60, -52], [68, -60], [72, -65]] }, // to the waterfall
  { pts: [[-1, -6], [-8, -26], [-6, -46], [-20, -62], [-26, -84], [-40, -100]] }, // up the river
  { pts: [[53, 34], [60, 46], [66, 56], [70, 68], [66, 78], [56, 84]] }, // to the tea gardens
  { pts: [[5, 54], [2, 64], [0, 76], [-8, 88]] },
];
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
export const PLACES = [
  { id: 'meadow', name: 'Lakeside meadow', at: [-31, 57], look: [10, -30], pitch: 0.02 },
  { id: 'viaduct', name: 'The viaduct', at: [14, -12], look: [-22, -46], pitch: 0.12 },
  { id: 'falls', name: 'The waterfall', at: [64, -52.5], look: [78.5, -70], pitch: 0.2 },
  { id: 'river', name: 'River meadows', at: [-22, -74], look: [-46, -112], pitch: 0.06 },
  { id: 'village', name: 'Hillside village', at: [-49, 41], look: [-86, 34], pitch: 0.17 },
  { id: 'tarn', name: 'The high tarn', at: [-97, 13.5], look: [-130, 0], pitch: 0.1 },
  { id: 'moonwater', name: 'Moonwater', at: [22, -44], look: [22, -62], pitch: 0.05 },
  { id: 'stillmere', name: 'Stillmere', at: [-63, -23], look: [-84, -26], pitch: 0.05 },
  { id: 'tea', name: 'Tea gardens', at: [58, 47], look: [73, 74], pitch: 0.14 },
  { id: 'south', name: 'South shore', at: [17, 55], look: [-4, -40], pitch: 0.05 },
];
