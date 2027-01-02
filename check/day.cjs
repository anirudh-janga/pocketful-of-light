const { play } = require('./browser.cjs');
const { READY, PROVE, open } = require('./painted.cjs');
// A whole day in the village, lived fast: everybody reaches every place of their day in good time, on ground that can be
// walked on, without standing about on the way and without ever being somewhere else from one moment to the next.
const MOST = { late: 90, stood: 15, wall: .1, jump: .02 }; // seconds, seconds, seconds and metres

/** Runs in the page. `fault` spoils one thing on purpose. */
const live = (fault) => {
  const S = globalThis.scene, DT = 1 / 15;
  const r = {}, trips = [], far = {};
  const near = (p, q, m) => Math.hypot(p.x - q.x, p.y - q.y) < m;
  // ground is known by the quarter metre, so an edge may be grazed
  const ground = (p) => S.open(p.x, p.y) || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => S.open(p.x + Math.cos(k * Math.PI / 4) * .15, p.y + Math.sin(k * Math.PI / 4) * .15));
  // a doorway, a bench and a seat at a table have no ground of their own
  const inWall = (p, from) => !ground(p) && !near(p, from, 1) && !near(p, p.todo, 1) && !globalThis.village.DOORS.some((d) => near(p, globalThis.village.atDoor(d, 0, 0), .9));
  for (const p of S.folk) { r[p.id] = new Set(); far[p.id] = 0; }
  const on = new Map(S.folk.map((p) => [p, { x: p.x, y: p.y, al: p.al, from: { x: p.x, y: p.y }, since: 0, stood: 0, wall: 0 }]));
  const [first] = S.folk;
  for (let i = 0; i < 24 * 150 / DT; i++) {
    if (fault === 'late') first.speed = .05;
    if (fault === 'jump' && i % 9000 === 50) first.x += 1;
    S.live(DT);
    if (fault === 'stood' && first.todo && on.get(first).since < 20) Object.assign(first, { x: on.get(first).x, y: on.get(first).y });
    for (const p of S.folk) {
      const q = on.get(p), moved = Math.hypot(p.x - q.x, p.y - q.y);
      if (fault === 'wall' && p === first && p.way?.length) p.way = [[p.way.at(-1)[0], p.way.at(-1)[1]]];
      // whoever steps out of a door is set onto its step while they cannot be seen
      if (!p.hidden && p.al > .05 && q.al > .05) far[p.id] = Math.max(far[p.id], moved - p.speed * p.hurry * DT);
      if (p.todo) {
        q.since += DT;
        if (moved < .001) q.stood += DT;
        if (!p.hidden && p.way && inWall(p, q.from)) q.wall += DT;
      } else {
        if (q.since) trips.push({ who: p.id, to: p.day[p.slot][1], late: q.since, stood: q.stood, wall: q.wall });
        Object.assign(q, { from: { x: p.x, y: p.y }, since: 0, stood: 0, wall: 0 });
      }
      if (!p.todo && p.slot >= 0) r[p.id].add(p.slot);
      Object.assign(q, { x: p.x, y: p.y, al: p.al });
    }
  }
  const missed = S.folk.flatMap((p) => p.day.filter((_, k) => !r[p.id].has(k)).map((d) => `${p.id} at the ${d[1]}`));
  return { trips, missed, far };
};

play(4345, 'village.html', READY, async (p, must) => {
  const faults = PROVE ? ['', 'late', 'stood', 'wall', 'jump'] : [''];
  for (const fault of faults) {
    await open(p);
    const { trips, missed, far } = await p.evaluate(live, fault);
    const over = (k) => trips.filter((t) => t[k] > MOST[k]).map((t) => `${t.who} to the ${t.to}: ${t[k].toFixed(1)}`);
    const jumped = Object.entries(far).filter(([, d]) => d > MOST.jump).map(([who, d]) => `${who} ${d.toFixed(2)} m`);
    const found = { late: [...missed, ...over('late')], stood: over('stood'), wall: over('wall'), jump: jumped };
    if (process.env.SAY || !fault) console.log(`a day${fault && ` with ${fault} put in`}: ${trips.length} walks, the longest ${Math.max(...trips.map((t) => t.late)).toFixed(0)} seconds`);
    if (fault) { must(`the fault "${fault}" is seen`, found[fault].length > 0); continue; }
    must('everybody walks all day', trips.length > 30, String(trips.length));
    must('everybody reaches every place of their day in time', !found.late.length, found.late.join('; '));
    must('nobody stands about on the way', !found.stood.length, found.stood.join('; '));
    must('nobody walks where there is no ground', !found.wall.length, found.wall.join('; '));
    must('nobody is somewhere else all at once', !found.jump.length, found.jump.join('; '));
  }
});
