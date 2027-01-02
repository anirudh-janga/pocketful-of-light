import fs from 'node:fs';
import { viewFor } from '../game/catalogue/person.ts';
import { held as compared, likenessOf, credits } from '../game/catalogue/likeness.ts';
import { find, GROUPS, ITEMS, itemOf } from '../game/catalogue/list.ts';
import { basis, eyed, held, leaned, lens, LIGHTS, moved, NEAREST, readAddress, spot, stands, turned, village, whole, writeAddress } from '../game/catalogue/look.ts';
import type { Box, V3 } from '../game/catalogue/look.ts';
import { planted } from '../game/catalogue/wood.ts';
import { between, must } from './say.ts';
// The catalog of the painted game: its list, its addresses, and how you move round a thing.
const gap = (a: V3, b: V3): number => Math.hypot(...a.map((v, k) => v - b[k]));

// ---- the list
const sheet = (on: string): object | null => {
  const file = `public/art/home-garden/${on}/things.json`;
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as { things: object }).things : null;
};
must('no two entries share an address', new Set(ITEMS.map((i) => i.id)).size === ITEMS.length);
for (const i of ITEMS) {
  must(`${i.id} can stand in an address`, /^[a-z]+(-[a-z]+)*$/.test(i.id));
  must(`${i.name} says what it is, in a sentence or two`, /^[A-Z].{8,110}\.$/.test(i.about), i.about);
  if (i.made.as === 'animal') must(`${i.id} names a model for each way it stands`, !!i.looks?.length && i.looks.every((l) => l.model));
  if (i.made.as === 'thing') must(`${i.id} is on its sheet`, i.made.thing in (sheet(i.made.on) ?? { [i.made.thing]: 1 }));
  if (i.made.as === 'person') must(`${i.id} has a pose for each look`, !!i.looks?.length && i.looks.every((l) => l.pose));
}
for (const g of GROUPS) must(`there is something under ${g}`, ITEMS.some((i) => i.group === g));
must('a search looks at names, groups and sentences', find('chalet').length === 2 && find('the train wheel').length > 0 && find('  ').length === ITEMS.length);
must('a flower is found by its botanical name, its country, its color and its season', ['hibiscus rosa', 'rose yellow', 'new england aster', 'flowers japan spring'].every((w) => find(w).length > 0));
const known = credits(fs.readFileSync('references/README.md', 'utf8'));
for (const id of compared) {
  must(`${id}, which has photographs, is in the list`, ITEMS.some((i) => i.id === id));
  for (const p of likenessOf(id)) must(`${id} is held against a photograph that is there: ${p}`, known.has(p));
}
must('a search for nothing we have finds nothing', find('submarine').length === 0);
must('an address nobody knows shows the first thing', itemOf('submarine') === ITEMS[0]);

// ---- addresses
for (const to of [{ id: 'cow', light: 'day', look: 0 }, { id: 'cow', light: 'lamplight', look: 2 }, { id: 'oak', light: 'evening', look: 0 }, { id: 'cow', light: 'day', look: 1 }]) {
  must(`${writeAddress(to)} leads back to what was shown`, JSON.stringify(readAddress(writeAddress(to))) === JSON.stringify(to));
}
must('a torn address still works', JSON.stringify(readAddress('#cow/noon/x')) === '{"id":"cow","light":"day","look":0}' && LIGHTS[0].id === 'day');

// ---- moving round
between('the village and the picture are turned back and forth without loss', gap(village(eyed([3, -7, 2])), [3, -7, 2]), 0, 1e-9);
const long: Box = { low: [-7, -1, 0], high: [7, 1, 3] }, small: Box = { low: [-.1, -.1, 0], high: [.1, .1, .4] };
for (const box of [long, small]) {
  for (const [shape, hidden] of [[.55, .2], [1.6, 0]] as const) {
    for (const from of [0, 90, -42]) {
      const e = whole(box, from, shape, hidden), b = basis(e), eye = stands(e);
      const seen = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => {
        const p = eyed([0, 1, 2].map((k) => (c >> k & 1 ? box.high : box.low)[k]) as unknown as V3);
        const d = (n: V3): number => p.reduce((s, v, k) => s + (v - eye[k]) * n[k], 0);
        return [d(b.right) / d(b.ahead) * lens() / shape, d(b.up) / d(b.ahead) * lens()];
      });
      must(`all of it is in the picture from ${from} degrees`, seen.every(([x, y]) => Math.abs(x) <= 1 && y >= -1 && y <= 1 - 2 * hidden + .01),
        seen.flat().map((v) => v.toFixed(2)).join(' '));
    }
  }
}
const e = whole(small, 0, 1);
must('the eye never goes under the ground', stands(turned(e, 0, 9))[2] > .05 && stands(moved(turned(e, 1, 9), 0, -9))[2] > .05);
must('the eye never goes inside what it looks at', held({ ...e, far: .001 }).far === NEAREST);
between('a tap in the middle means what is in the middle', gap(spot(e, 0, 0, e.far, 1), e.at), 0, 1e-9);
between('leaning in puts the spot in the middle', gap(leaned(e, [1, 2, 1], 1).at, [1, 2, 1]), 0, 1e-9);

// ---- neighbors turn with you
const all = new Set(['0_idle', '1_idle', '2_idle', '3_idle', '4_idle', '5_idle', '5.5_idle', '6_idle', '6.5_idle', '7_idle', '5_talk', '6_talk', '7_talk']);
const has = (v: string): boolean => all.has(v);
must('from the front you see the front', viewFor('idle', -Math.PI / 2, has) === '6_idle' && viewFor('talk', -Math.PI / 2, has) === '6_talk');
for (let a = -7; a < 7; a += .13) must('from every side there is a drawing', has(viewFor('idle', a, has)) && has(viewFor('talk', a, has)));

// ---- the meadow
const trees = [...planted().values()].flatMap((l) => l.filter((_, k) => k % 4 < 2).reduce<number[][]>((o, v, k) => { if (k % 2) o.at(-1)!.push(v); else o.push([v]); return o; }, []));
must('no tree of the wood stands on the meadow', trees.every(([x, y]) => Math.hypot(x, y) >= 30));
if (fs.existsSync('art/manifest.json')) must('the list has a place in the art store', fs.readFileSync('art/manifest.json', 'utf8').includes('"catalogue"'));
