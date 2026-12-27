import { pickets, smokes, ivy } from './chalet.js';
import { Solid } from './solid.js';
import { HOMES, FENCES, STATION, front } from './village.js';
import { railAt } from './track.js';
import { bridges, hAt } from './land.js';
import { washing, beehive, well, woodpile, platform, platformLamp, PLATFORM, footbridge, ivyLeaves, chimneySmoke } from './lib/yard.js';
import { rr } from './lib/house.js';
import { isle } from './isles/here.js';
// Draws every building, and the small things round it: fences, washing, the
// station platform, footbridges, ivy and chimney smoke. The buildings
// themselves are drawn by the place they belong to.
export function buildHomes(scene) {
  const S = new Solid(); smokes.length = ivy.length = 0; for (const h of HOMES) isle.buildings[h.type].draw(S, h);
  for (const { h, pts } of FENCES) pickets(S, pts, hAt, [...front(h, h.r + 1.9), 0.75]);
  // little things that show somebody lives here
  const prop = (h, d, s) => { const [x, z] = front(h, d, s); return [x, hAt(x, z), z]; };
  HOMES.forEach((h, i) => {
    if (!isle.lived.includes(h.type)) return;
    const k = i % 4;
    if (k === 0) washing(S, prop(h, -h.r - 1.2, -1.1), prop(h, -h.r - 1.2, 1.1));
    if (k === 1) for (let q = 0; q < 3; q++) beehive(S, prop(h, 0.4 - q * 0.6, h.r + 0.75), h.ry);
    if (k === 2) well(S, prop(h, 1.2, h.r + 1.7));
    if (k === 3) woodpile(S, prop(h, 0, -h.r - 0.5), h.ry);
  });
  // the station platform follows the curve of the rails
  if (isle.platform !== false) {
    const look = { ...PLATFORM, ...isle.platform }, p = {}, q = {};
    for (let s = STATION - 13; s < STATION + 0.6; s += 0.5) {
      railAt(s, p);
      railAt(s + 0.5, q);
      const turn = -Math.atan2(q.z - p.z, q.x - p.x), n = [Math.sin(turn), Math.cos(turn)];
      platform(S, p, n, turn, look);
      if (Math.round(s * 2) % 10 === 0) platformLamp(S, p.x + n[0] * 2, p.y, p.z + n[1] * 2, turn, look);
    }
  }
  for (const b of bridges) footbridge(S, b);
  const mesh = S.mesh(); scene.add(mesh);
  const leaves = ivyLeaves(ivy, rr), smoke = chimneySmoke(smokes);
  for (const mesh of [...leaves, smoke.mesh]) scene.add(mesh);
  return { mesh, update: smoke.update };
}
