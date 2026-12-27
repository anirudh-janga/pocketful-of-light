import { clamp, ss, noise, fbm } from '../util.js';
// Shapes of land and water that any place can be made from. Pure numbers: this
// file knows nothing about which place it is helping to build.

// sharp mountain ridges, 0 to 1
export const ridge = (x, z) => { let a = 1, f = 1 / 74, y = 0, n = 0, k = 1; for (let o = 0; o < 6; o++) { let q = 1 - Math.abs(noise(x * f + 13 + o * 7, z * f + 5) * 2 - 1); q = Math.pow(q, 1.35) * k; y += q * a; n += a; k = clamp(q * 1.6, 0.25, 1); a *= 0.5; f *= 2.1; } return y / n; };

// Lakes on land, each an uneven oval at its own height. Gives back, for any
// spot, how far it is from the nearest shore (below 0 is water) and that lake's height.
// A lake may bring its own `edge(x, z)` instead of the oval, for a canal or a pool.
export function stillWaters(lakes) {
  const oval = (q, x, z) => (Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz) - 1 + (fbm(x / 9 + 31, z / 9) - 0.47) * 0.45) * 10;
  return (x, z) => { let e = 1e9, l = lakes[0]; for (const q of lakes) { const d = q.edge ? q.edge(x, z) : Math.abs(x - q.x) > 60 || Math.abs(z - q.z) > 60 ? 99 : oval(q, x, z); if (d < e) { e = d; l = q; } } return { e, y: l ? l.y : -99, lake: l }; };
}
// distance from a spot to a line of points [x, z]
export function toLine(pts, x, z) { let m = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return m; }
// a rounded hill: 1 at the middle, 0 beyond the radius
export const mound = (x, z, cx, cz, r, rz = r) => ss(1, 0.3, Math.hypot((x - cx) / r, (z - cz) / rz) + (noise(x / 9 + cx, z / 9) - 0.5) * 0.16);
// gentle ground that never lies quite flat
export const rolling = (x, z, size = 24, high = 3) => (fbm(x / size + 3, z / size, 3) - 0.42) * high;
