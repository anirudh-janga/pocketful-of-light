import { W, T, isWater } from '../world/world.js';
import { hash2 } from '../core/rng.js';

// The railway dresses itself: signals along the straights, lamps at bridge
// ends, hedges beside farmland, and wildflowers, bushes and the odd bench in
// the meadows.
const STEP = [-W, 1, W, -1];

export function dress(game, path) {
  const w = game.world, tr = game.track;
  const dirTo = (a, b) => STEP.indexOf(b - a);
  const ok = (i) => {
    if (i < 0 || i >= w.tiles.length || w.objKind[i] || tr.has(i)) return false;
    const t = w.tiles[i];
    if (isWater(t) || t === T.STONE || t === T.DIRT) return false;
    return !game.stations.at[i] && !game.cargo.at[i];
  };
  const put = (i, kind) => { if (ok(i)) w.setObject(i % W, (i / W) | 0, kind, Math.floor(hash2(i % W, (i / W) | 0, 5) * 255)); };
  const side = (i, d, s, n) => i + STEP[(d + s) & 3] * n;
  const season = game.season;
  const flowers = season === 'summer' ? ['sunflowers', 'lavender', 'flowerbed'] : season === 'autumn' ? ['pumpkins', 'flowerbed', 'bush'] : season === 'winter' ? ['bush', 'hedge'] : ['tulips', 'flowerbed', 'lavender'];
  let run = 0;
  for (let k = 1; k < path.length - 1; k++) {
    const i = path[k], x = i % W, y = (i / W) | 0;
    const d = dirTo(path[k - 1], i), straight = dirTo(i, path[k + 1]) === d;
    run = straight ? run + 1 : 0;
    const water = isWater(w.tiles[i]), wasWater = isWater(w.tiles[path[k - 1]]), nextWater = isWater(w.tiles[path[k + 1]]);
    if (!water && (wasWater || nextWater)) { put(side(i, d, 1, 1), 'lamp'); put(side(i, d, 3, 1), 'lamp'); continue; }
    if (water || w.tiles[i] === T.STONE) continue;
    if (straight && run % 14 === 7) { put(side(i, d, 3, 1), 'signal'); continue; }
    for (const s of [1, 3]) {
      const h = hash2(x * 3 + s, y, 17);
      const n1 = side(i, d, s, 1), n2 = side(i, d, s, 2);
      if (!ok(n1)) continue;
      if (w.tiles[n2] === T.FIELD) { if (h < 0.55) put(n1, 'hedge'); continue; }
      if (w.tiles[n1] === T.FOREST) continue;
      if (h < 0.14) put(n1, flowers[Math.floor(h * 100) % flowers.length]);
      else if (h < 0.22) put(n2, flowers[Math.floor(h * 37) % flowers.length]);
      else if (h < 0.29) put(n2, 'bush');
      else if (h < 0.305 && straight) put(n2, 'bench');
    }
  }
}
