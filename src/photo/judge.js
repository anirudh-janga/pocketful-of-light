import { TILE, W, T, KINDS, BUILT, isWater } from '../world/world.js';

// Looks at what is inside a camera frame (a box of world pixels) and says
// what the picture shows and how good it is. Everything is read from the
// valley itself, so what counts is what you can see.

const TREES = new Set(['oak', 'pine', 'maple', 'birch', 'cherry', 'apple']);
const SNOWLINE = { winter: 0.56, spring: 0.76, autumn: 0.8, summer: 0.86 };

// What is in the frame: { main, others, tags, where, ... }.
export function look(game, f) {
  const { world: w, track, trains, stations, cargo, landmarks, life } = game;
  const inside = (x, y, m = 0) => x > f.x0 + m && x < f.x1 - m && y > f.y0 + m && y < f.y1 - m;
  const fw = f.x1 - f.x0, fh = f.y1 - f.y0, mx = (f.x0 + f.x1) / 2, my = (f.y0 + f.y1) / 2;

  // the trains, best placed first
  const seen = [];
  for (const t of trains.within(f.x0, f.y0, f.x1, f.y1)) {
    const cars = t.cars.map((c, k) => trains.carPose(t, k)), shown = cars.filter((P) => !track.isTunnel(P.tile) && inside(P.x, P.y, 6));
    if (!shown.length) continue;
    const near = Math.min(...shown.map((P) => Math.hypot((P.x - mx) / fw, (P.y - my) / fh)));
    seen.push({ t, cars, shown, part: shown.length / cars.length, near, weight: shown.length * (1.2 - near) * (t === game.follow ? 2 : 1) });
  }
  seen.sort((a, b) => b.weight - a.weight);
  const main = seen[0] || null;
  const others = seen.slice(1).filter((s) => s.shown.length >= 2);

  // the scenery
  const n = { all: 0, sea: 0, lake: 0, rock: 0, snow: 0, wood: 0, farm: 0, flower: 0, house: 0 };
  let portal = false;
  for (let y = Math.max(0, Math.floor(f.y0 / TILE)); y <= f.y1 / TILE; y++) for (let x = Math.max(0, Math.floor(f.x0 / TILE)); x <= f.x1 / TILE; x++) {
    const i = y * W + x, t = w.tiles[i], k = KINDS[w.objKind[i]];
    n.all++;
    if (isWater(t)) { if (w.ocean[i]) n.sea++; else n.lake++; }
    if (t === T.STONE) { n.rock++; if (w.elev[i] > SNOWLINE[game.season]) n.snow++; if (track.has(i)) portal = true; }
    if (t === T.FIELD) n.farm++;
    if (t === T.MEADOW) n.flower++;
    if (k && BUILT.has(k)) n.house++;
    else if (k && TREES.has(k)) n.wood++;
  }
  const share = (q) => q / Math.max(1, n.all);
  const tags = new Set();
  if (share(n.sea) > 0.1) tags.add('sea');
  if (share(n.lake) > 0.07) tags.add('lake');
  if (share(n.rock) > 0.12) tags.add('peaks');
  if (share(n.wood) > 0.14) tags.add('woods');
  if (share(n.farm) > 0.07) tags.add('farm');
  if (n.house >= 5) tags.add('town');

  const st = stations.list.find((s) => !s.industry && inside(s.x * TILE + 8, s.y * TILE + 8, 10));
  if (st && st.waiting >= 5) tags.add('crowd');
  const mill = cargo.list.find((q) => inside(q.x * TILE + 8, q.y * TILE, 8));
  if (mill) tags.add('industry');

  let mark = null;
  if (main) {
    mark = main.shown.map((P) => landmarks.at.get(P.tile)).find((l) => l?.kind === 'viaduct') || null;
    if (main.shown.some((P) => track.isBridge(P.tile))) tags.add('bridge');
    if (portal && (main.part < 1 || main.shown.some((P) => near(track, P.tile)))) tags.add('tunnel');
    if (others.length) tags.add('meet');
    tags.add(`engine:${main.t.engine}`);
    if (main.t.load) tags.add(`cargo:${main.t.load}`);
    if (main.t.special) tags.add(`special:${main.t.paint}`);
  }

  // the light and the weather
  const { dark, weather } = life.state;
  if (dark > 0.12 && dark < 0.75) tags.add('golden');
  else if (dark >= 0.75) tags.add('night');
  if (weather === 'rain' || weather === 'snow') tags.add(weather);
  if (game.festivals.cur && tags.has('town')) tags.add('festival');

  // where it is, for the caption
  let town = null, bd = Infinity;
  for (const t of w.towns) { const d = Math.hypot(t.x * TILE - mx, t.y * TILE - my); if (d < bd) { bd = d; town = t; } }
  const place = mark ? `on the ${mark.name}` : tags.has('tunnel') ? `at a tunnel near ${town.name}` : st ? `at ${st.name}` : mill ? `at ${mill.name}` : tags.has('bridge') ? `crossing the water near ${town.name}`
    : tags.has('sea') ? `by the sea near ${town.name}` : tags.has('peaks') ? `under the peaks near ${town.name}` : bd < town.R * TILE ? `in ${town.name}` : `near ${town.name}`;
  return { frame: f, main, others, tags, place, station: st || nearestStation(stations, mx, my) };
}

function near(track, i) {
  for (const o of [1, -1, W, -W, 2, -2, 2 * W, -2 * W]) if (track.has(i + o) && track.isTunnel(i + o)) return true;
  return false;
}

function nearestStation(stations, x, y) {
  let best = null, bd = 60 * TILE;
  for (const s of stations.list) { if (s.industry) continue; const d = Math.hypot(s.x * TILE - x, s.y * TILE - y); if (d < bd) { bd = d; best = s; } }
  return best;
}

// Scenery and moments, and what each adds to a picture.
const SCENES = [
  ['bridge', 14, 'A train over the water'], ['tunnel', 14, 'At the tunnel mouth'], ['meet', 12, 'Two trains together'], ['crowd', 9, 'A busy platform'],
  ['sea', 9, 'The sea'], ['lake', 7, 'Water in the landscape'], ['peaks', 9, 'Mountains'], ['industry', 7, 'Industry at work'], ['woods', 5, 'Deep woods'], ['farm', 5, 'Farmland'], ['town', 5, 'A town'],
];
const MOMENTS = [['golden', 12, 'Golden light'], ['night', 9, 'Lamps in the dark'], ['rain', 7, 'Rain'], ['snow', 7, 'Falling snow'], ['festival', 6, 'A festival']];

// Marks out of 100, as stars, with the reasons and one tip.
export function judge(view) {
  const { frame: f, main, tags } = view, marks = [];
  const add = (pts, text) => { if (pts >= 1) marks.push([Math.round(pts), text]); };
  let tip = '';
  const scenes = SCENES.filter(([id]) => tags.has(id)).sort((a, b) => b[1] - a[1]);
  const scenery = (max) => { let left = max; for (const [, pts, text] of scenes) { const p = Math.min(pts, left); add(p, text); left -= p; } return max - left; };
  if (!main) {
    // a quiet landscape is worth a little on its own
    scenery(20);
    for (const [id, pts, text] of MOMENTS) if (tags.has(id)) add(pts, text);
    const pts = marks.reduce((s, m) => s + m[0], 0);
    return { points: pts, stars: pts >= 20 ? 2 : 1, marks, tip: 'Wait for a train to come through.' };
  }
  const fw = f.x1 - f.x0, fh = f.y1 - f.y0;
  // how well the train fills the frame
  const xs = main.shown.map((P) => P.x), ys = main.shown.map((P) => P.y);
  const span = Math.max((Math.max(...xs) - Math.min(...xs) + 24) / fw, (Math.max(...ys) - Math.min(...ys) + 24) / fh);
  const size = span < 0.5 ? span / 0.5 : 1;
  add(22 * size, size > 0.85 ? 'The train fills the frame' : 'The train in view');
  if (size < 0.55) tip = 'Zoom in: the train is small in the frame.';
  // the whole train, unless a tunnel is hiding some of it
  const whole = tags.has('tunnel') ? 1 : main.part;
  add(16 * whole, whole > 0.99 ? 'The whole train' : 'Part of the train');
  if (whole < 0.8 && !tip) tip = 'Try to fit the whole train in.';
  // the engine on a third, or dead centre, with room to run into
  const E = main.cars[0], ex = (E.x - f.x0) / fw, ey = (E.y - f.y0) / fh;
  const engine = main.shown.includes(E);
  if (engine) {
    const off = Math.min(...[[1 / 3, 1 / 3], [2 / 3, 1 / 3], [1 / 3, 2 / 3], [2 / 3, 2 / 3], [0.5, 0.5], [1 / 3, 0.5], [2 / 3, 0.5]].map(([a, b]) => Math.hypot(ex - a, ey - b)));
    const placed = Math.max(0, 1 - off / 0.22);
    add(14 * placed, 'Nicely composed');
    const ahead = Math.cos(E.a) > 0.4 ? 1 - ex : Math.cos(E.a) < -0.4 ? ex : Math.sin(E.a) > 0 ? 1 - ey : ey;
    if (ahead > 0.28) add(8, 'Room to run into');
    else if (!tip) tip = 'Leave some space in front of the engine.';
    if (placed < 0.3 && !tip) tip = 'Put the engine on one of the grid lines.';
  } else if (!tip) tip = 'Keep the engine in the picture.';
  const got = scenery(26);
  if (got < 12 && !tip) tip = 'Look for a bridge, a shore, a tunnel or a busy station.';
  for (const [id, pts, text] of MOMENTS) if (tags.has(id)) add(pts, text);
  if (main.t.special) add(10, 'A rare train');
  const points = Math.min(100, marks.reduce((s, m) => s + m[0], 0));
  const stars = points >= 90 ? 5 : points >= 78 ? 4 : points >= 62 ? 3 : points >= 42 ? 2 : 1;
  if (!tip) tip = stars === 5 ? 'A picture for the front page!' : 'Lovely. Softer light or some weather would lift it further.';
  return { points, stars, marks, tip };
}
