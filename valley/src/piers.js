import { Solid, M, BOX, CYL } from './solid.js';
import { WALKS } from './gangway.js';
import { hAt } from './land.js';
import { dice, mix } from './util.js';
// Draws the plank walks: boards, posts down to the sand, and a rope to hold.
const { pick, rr } = dice(71);
export function buildPiers(scene) {
  const S = new Solid(); let n = 0;
  for (const w of WALKS) {
    if (w.drawn) continue; n++; const [ax, ay, az] = w.a, [bx, by, bz] = w.b, flat = Math.hypot(bx - ax, bz - az), L = Math.hypot(flat, by - ay), ry = -Math.atan2(bz - az, bx - ax), rz = Math.atan2(by - ay, flat), W = w.wide || 1.24, P = (t) => [mix(ax, bx, t), mix(ay, by, t), mix(az, bz, t)], k1 = Math.round(L / 0.2), ox = Math.sin(ry), oz = Math.cos(ry);
    for (let k = 0; k <= k1; k++) { const [x, y, z] = P(k / k1); S.put(BOX, pick(['#b08a5f', '#a57f55', '#bb946a', '#a9875f']), M(x, y + rr(-0.006, 0.006), z, ry, 0.185, 0.05, W + rr(-0.05, 0.05), 0, rz)); }
    if (w.crossing) continue; for (const s of [-1, 1]) { const m = P(0.5); S.put(BOX, '#7d6850', M(m[0] + ox * s * W * 0.4, m[1] - 0.08, m[2] + oz * s * W * 0.4, ry, L, 0.1, 0.09, 0, rz)); }
    const posts = Math.max(2, Math.round(L / 1.5)); for (let k = 0; k <= posts; k++) for (const s of [-1, 1]) { const [x, y, z] = P(k / posts), px = x + ox * s * W * 0.48, pz = z + oz * s * W * 0.48, low = Math.min(hAt(px, pz) - 0.4, y - 0.2), top = y + 0.5; S.put(CYL, '#7d6850', M(px, (low + top) / 2, pz, 0, 0.055, top - low, 0.055)); S.put(CYL, '#f0e6d2', M(px, top, pz, 0, 0.062, 0.035, 0.062)); if (k < posts) { const [qx, qy, qz] = P((k + 1) / posts); for (let j = 0; j < 4; j++) { const f = (j + 0.5) / 4, sag = -0.1 * (1 - (2 * f - 1) ** 2), slope = Math.atan2(qy - y, Math.hypot(qx - x, qz - z)) + (2 * f - 1) * 0.12; S.put(BOX, '#e6d6b4', M(mix(x, qx, f) + ox * s * W * 0.48, mix(y, qy, f) + 0.44 + sag, mix(z, qz, f) + oz * s * W * 0.48, ry, L / posts / 4 + 0.03, 0.025, 0.025, 0, slope)); } } }
  }
  const mesh = S.mesh(); if (n) scene.add(mesh); return mesh;
}
