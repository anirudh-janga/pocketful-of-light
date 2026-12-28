import { METRES } from '../src/core/thing.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { along } from '../src/map/railway.ts';
import { must } from './say.ts';
import { RAIL } from './standards.ts';
// The land, the water and the railway, measured against each other and the real world.
export const land = new Land(firnmere);
const { railway } = land;

for (const s of land.streams) {
  let drop = true;
  let under = true;
  s.spots.forEach((p, i) => {
    if (i && p.y > s.spots[i - 1].y + 1e-6) drop = false;
    if (land.inside(p.x, p.z) && land.at(p.x, p.z) > p.y + 0.15) under = false;
  });
  must(`${s.name} runs downhill`, drop);
  must(`${s.name} is not buried`, under);
}
let steepest = 0;
let tightest = Infinity;
const REACH = 3; // units between the spots that are compared
for (let k = 0; k < railway.length; k++) {
  const [a, b, c] = [along(railway, k), along(railway, k + REACH), along(railway, k + 2 * REACH)];
  const far = Math.hypot(b.x - a.x, b.z - a.z);
  steepest = Math.max(steepest, Math.abs(b.y - a.y) / far);
  const turn = Math.abs(((c.turn - a.turn + 9.42478) % 6.28319) - 3.14159) / 2;
  tightest = Math.min(tightest, (far / Math.max(turn, 1e-6)) * METRES);
  must(`the line is out of the lake at ${k}`, firnmere.lake(a.x, a.z) > 1);
  must(`the line is above the water at ${k}`, a.y > 0.2);
}
must('the line is no steeper than a real one', steepest <= RAIL.steepest * 1.02, `${(steepest * 100).toFixed(2)}%`);
must('the line curves no tighter than a real one', tightest >= RAIL.tightest, `${tightest.toFixed(0)} m`);
for (let x = -60; x <= 60; x += 2) {
  for (let z = -60; z <= 60; z += 2) if (firnmere.lake(x, z) < -1.5) must(`there is water at ${x}, ${z}`, land.at(x, z) < -0.05);
}
