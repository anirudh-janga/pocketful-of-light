// What must be true of the whole island: every place is its own, and the
// libraries never lean on the engine.
import './browserless.mjs';
import { readdirSync, readFileSync } from 'node:fs';
const { ISLES } = await import('../src/isles/here.js'), { PLACES9 } = await import('../src/places.js'), { MOMENTS, PAGES } = await import('../src/journal.js');
let bad = 0; const check = (name, why) => { if (why) bad++; console.log(why ? 'FAIL' : 'pass', 'island:', name, why ? `(${why})` : ''); };
const all = Object.values(ISLES), twice = (l) => l.filter((x, i) => l.indexOf(x) !== i);
check('every open place is built', PLACES9.filter((p) => p.open && !ISLES[p.id]).map((p) => p.id).join());
check('no two places share a building', twice(all.flatMap((i) => Object.values(i.buildings).map((b) => b.name))).join());
check('no two places share a building design', twice(all.flatMap((i) => Object.values(i.buildings).map((b) => b.draw.toString()))).length && 'same drawing twice');
check('no two places share colours', twice(all.map((i) => JSON.stringify(i.palette || {}))).length && 'same palette');
check('no two places share an animal or a sight', twice(all.flatMap((i) => [...Object.keys(i.animals || {}), ...Object.keys(i.sights || {})])).join());
const away = all.filter((i) => i.id !== 'edelbrook');
check('each has five buildings, an animal and two moments of its own', away.filter((i) => Object.keys(i.buildings).length < 6 || !Object.keys(i.animals || {}).length || i.moments?.({ dark: () => 0, warm: () => 0 }).length < 2 || !i.landmark).map((i) => i.id).join());
check('every moment and journal entry has its own name', twice(MOMENTS.map((m) => m.id)).join() || twice(PAGES.flatMap((g) => g.items.map((i) => (i.type || g.type) + ':' + i.id))).join());
{ // libraries and places describe; the engine builds. So neither may import the engine.
  const root = new URL('../src/', import.meta.url), tools = /^(three.*|\.\/[^/]+|(\.\.\/)+(util|solid|chalet|light|cards|mats|wind)\.js|(\.\.\/)+lib\/[a-z]+\.js)$/, wrong = [];
  for (const d of ['lib', 'isles']) for (const f of readdirSync(new URL(d, root), { recursive: true })) if (String(f).endsWith('.js')) for (const [, from] of readFileSync(new URL(`${d}/${f}`, root), 'utf8').matchAll(/from '([^']+)'/g)) if (!tools.test(from) && !(String(f) === 'here.js')) wrong.push(`${d}/${f} uses ${from}`);
  check('libraries and places do not import the engine', wrong.join('; ')); }
process.exit(bad ? 1 : 0);
