import { hAt, field, dWater, decks } from './land.js';
import { railAt, gapAt } from './track.js';
import { STATION } from './village.js';
import { isle } from './isles/here.js';
import { clamp } from './util.js';
// The way off a platform that has no ground beside it, such as one at the end of
// a pier: a boarded crossing over the rails, then a plank walk down to the shore.
// Only numbers here; piers.js draws them. A place can add walks of its own too.
const dry = (x, z) => field(dWater, x, z) > 0.8 && hAt(x, z) > 0.3;
export const WALKS = [];
{
  const end = STATION - 12.4, a = railAt(end - 0.25, {}), b = railAt(end + 0.25, {}), p = railAt(end, {}), l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, at = (off) => [p.x + nx * off, p.z + nz * off];
  const beside = [1.6, 2.6, 3.4].some((o) => dry(...at(o)) && Math.abs(hAt(...at(o)) - p.y) < 1.2);
  if (!beside && gapAt(end) < 9) for (let d = 3; d < 34; d += 0.5) { const [x, z] = at(-d); if (!dry(x, z)) continue; const far = Math.max(d + 1.2, (p.y - hAt(x, z)) * 2.2 + 1.4), [ex, ez] = at(-far), c = at(2.2), m = at(-1.5); WALKS.push({ a: [c[0], p.y + 0.06, c[1]], b: [m[0], p.y + 0.06, m[1]], crossing: true }, { a: [m[0], p.y + 0.06, m[1]], b: [ex, hAt(ex, ez) - 0.04, ez] }); break; }
}
for (const w of isle.walks || []) WALKS.push(w);
for (const w of WALKS) decks.push({ a: w.a.map((v, i) => (i === 1 ? v - 0.08 : v)), b: w.b.map((v, i) => (i === 1 ? v - 0.08 : v)), rise: 0, w: clamp(w.wide || 1.24, 0.8, 3) / 2 });
