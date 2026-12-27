import { clamp } from './util.js';
// Finds out where you can walk in a room by looking at its furniture: anything
// between the floor and your head is in the way, except something low enough to
// sit on. Only numbers; inside.js owns the rooms.
const CELL = 0.04, LOW = 0.03, SEAT = 0.4, HEAD = 0.86, BODY = 0.055;
export function floorplan(geo, L, half) {
  const nx = Math.ceil(L / CELL), nz = Math.ceil((half * 2) / CELL), top = new Float32Array(nx * nz), p = geo.attributes.position.array, ix = geo.index?.array, n = ix ? ix.length : p.length / 3, at = (k) => (ix ? ix[k] : k) * 3;
  for (let t = 0; t < n; t += 3) {
    const a = at(t), b = at(t + 1), c = at(t + 2); if (Math.min(p[a + 1], p[b + 1], p[c + 1]) > HEAD || Math.max(p[a + 1], p[b + 1], p[c + 1]) < LOW) continue;
    const far = Math.max(Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]), Math.hypot(p[a] - p[c], p[a + 1] - p[c + 1], p[a + 2] - p[c + 2]), Math.hypot(p[b] - p[c], p[b + 1] - p[c + 1], p[b + 2] - p[c + 2])), m = Math.min(60, Math.ceil(far / (CELL * 0.7)));
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / (m || 1), v = j / (m || 1), w = 1 - u - v, y = p[a + 1] * w + p[b + 1] * u + p[c + 1] * v; if (y < LOW || y > HEAD) continue; const X = Math.floor((p[a] * w + p[b] * u + p[c] * v + L / 2) / CELL), Z = Math.floor((p[a + 2] * w + p[b + 2] * u + p[c + 2] * v + half) / CELL); if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue; const k = Z * nx + X; if (y > top[k]) top[k] = y; }
  }
  // the highest thing within a body's width
  const over = (x, z) => { if (Math.abs(x) > L / 2 - 0.1 || Math.abs(z) > half - 0.09) return 9; let h = 0; const r = Math.ceil(BODY / CELL), X = Math.floor((x + L / 2) / CELL), Z = Math.floor((z + half) / CELL); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = X + i, b = Z + j; if (a < 0 || b < 0 || a >= nx || b >= nz || Math.hypot((a + 0.5) * CELL - L / 2 - x, (b + 0.5) * CELL - half - z) > BODY + CELL * 0.35) continue; h = Math.max(h, top[b * nx + a]); } return h; };
  const free = (x, z) => over(x, z) < SEAT;
  // the nearest free spot to where the room would like you to begin
  const near = (x, z) => { for (let r = 0; r < 1.2; r += CELL) for (let a = 0; a < 6.28; a += 0.4) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (free(X, Z)) return [X, Z]; } return [x, z]; };
  // on a seat your eyes are lower than when you stand
  const sitting = (x, z) => clamp((over(x, z) - 0.12) / 0.14);
  return { free, near, sitting, over };
}
// one step, sliding along whatever is in the way
export function shuffle(plan, at, dx, dz) { for (const t of [0, 0.5, -0.5, 1.0, -1.0, 1.4, -1.4]) { const c = Math.cos(t), s = Math.sin(t), x = at[0] + (dx * c - dz * s) * c, z = at[1] + (dx * s + dz * c) * c; if (plan.free(x, z)) { at[0] = x; at[1] = z; return true; } } return false; }
