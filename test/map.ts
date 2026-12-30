import { METRES } from '../src/core/thing.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { along } from '../src/map/railway.ts';
import { hash, mix, noise, smooth } from '../src/lib/numbers.ts';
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

// ---- noise keeps the answers it has given: they must be the ones it would have worked out afresh
const afresh = (x: number, y: number): number => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const u = smooth(0, 1, x - i);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), smooth(0, 1, y - j));
};
let odd = 0;
for (let k = 0; k < 60000; k++) { // more corners than it keeps, near nought and far off, and some twice
  const [x, y] = [(k % 311) * 7.3 - 1100, Math.floor(k / 97) * 5.7 - 1700];
  if (noise(x, y) !== afresh(x, y) || noise(-y, x) !== afresh(-y, x)) odd++;
}
must('kept noise is the same as noise worked out afresh', odd === 0, `${odd}`);
