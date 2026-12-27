// Lays buildings out in rows, for towns. A row follows a line of points and
// faces to one side of it. Whatever does not fit is left out.
// tools: what the engine hands to a place's settle(): build, R, land, rr, pick.
export function row({ build, R, land, rr }, pts, types, { gap = 0.15, face = 1, dry = 0.6, clear = 2.2, o = () => ({}), max = 99, turn = 0 } = {}) {
  let n = 0, spare = 0; const { hAt, field, dWater, dRail, dHome } = land, out = [];
  for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let d = spare; for (; n < max; ) { const t = types[n % types.length], r = R[t]; if (d + r > L) { spare = Math.max(0, d - L); break; } const u = d + r, x = ax + dx * u, z = az + dz * u; if (field(dRail, x, z) > Math.min(7.8, r + clear) && field(dWater, x, z) > r * 0.75 + dry && field(dHome, x, z) > r * 0.45 && hAt(x, z) > 0.3) out.push(build(t, x, z, Math.atan2(-dz * face, dx * face) + turn + rr(-0.03, 0.03), o(n))); n++; d += r * 2 + gap; } }
  return out;
}
export const arc = (cx, cz, r, from, to, n = 24, squash = 1) => Array.from({ length: n + 1 }, (_, k) => { const a = from + ((to - from) * k) / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r * squash]; });
