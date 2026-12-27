// Can you walk there? Spreads out from the station platform one step at a time,
// by the same rules as your feet, and says which doors it never came to.
export function reach(K, HOMES, names) {
  const G = 0.45, seen = new Map(), at = (i, j) => i * 100003 + j, p = K.platformAt(), q = [[Math.round(p.x / G), Math.round(p.z / G)]]; seen.set(at(...q[0]), 1);
  for (let n = 0; n < q.length; n++) { const [i, j] = q[n]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const k = at(i + a, j + b); if (seen.has(k) || !K.step(i * G, j * G, (i + a) * G, (j + b) * G)) continue; seen.set(k, 1); q.push([i + a, j + b]); } }
  const near = (x, z, r) => { for (let i = Math.floor((x - r) / G); i <= (x + r) / G; i++) for (let j = Math.floor((z - r) / G); j <= (z + r) / G; j++) if (seen.has(at(i, j)) && Math.hypot(i * G - x, j * G - z) < r) return true; return false; };
  const missed = HOMES.filter((h) => !h.water && !near(h.x, h.z, h.r + 1.2)); return { near, area: q.length * G * G, missed: missed.map((h) => `${names[h.type] || h.type} ${h.x.toFixed(0)},${h.z.toFixed(0)}`) };
}
