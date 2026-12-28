// Is everything the game draws in the catalogue, and in its document?
//   node valley/test/catalogue.mjs           checks
//   node valley/test/catalogue.mjs --write   writes the list in plans/CATALOGUE.md anew
import './browserless.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

const { GROUPS, ENTRIES } = await import('../src/catalogue/entries.js');
const { ISLES } = await import('../src/isles/here.js');
const { TRAINS, CARS } = await import('../src/roster.js');
const { COMMON } = await import('../src/fauna.js');
const { KINDS } = await import('../src/woods.js');
const { FLOWERS } = await import('../src/blooms.js');

const DOCUMENT = new URL('../../plans/CATALOGUE.md', import.meta.url);
const START = '<!-- the list: written by valley/test/catalogue.mjs --write -->', END = '<!-- end of the list -->';
let bad = 0;
const check = (name, why) => {
  if (why) bad++;
  console.log(why ? 'FAIL' : 'pass', `catalogue: ${name}`, why ? `(${why})` : '');
};
const ids = new Set(ENTRIES.map((e) => e.id));
const missing = (wanted) => wanted.filter((id) => !ids.has(id)).join(', ');
const places = Object.values(ISLES);
const eachPlace = (field, f) => places.flatMap((I) => Object.keys(I[field] || {}).map((k) => f(I, k)));

check('no two things share an id', ENTRIES.length !== ids.size && `${ENTRIES.length - ids.size} do`);
check('everything has a name', ENTRIES.filter((e) => !e.name).map((e) => e.id).join(', '));
check('every train and its room', missing(TRAINS.flatMap((T) => [`train-${T.id}`, `room-${T.id}`])));
check('every engine and carriage', missing(Object.keys(CARS).map((id) => `car-${id}`)));
check('every building', missing(eachPlace('buildings', (I, k) =>
  `${I.landmarks?.includes(k) ? 'landmark' : 'home'}-${I.id}-${k}`)));
check('every piece of its own that a place has', missing(eachPlace('pieces', (I, k) => `piece-${I.id}-${k}`)));
check('every place names a landmark', places.filter((I) =>
  !ENTRIES.some((e) => e.id.includes(`-${I.id}-`) && e.group === 'Landmarks')).map((I) => I.id).join(', '));
check('every landmark a place names is one of its buildings', places.flatMap((I) =>
  (I.landmarks || []).filter((k) => !I.buildings[k])).join(', '));
const ELSEWHERE = { butterfly: 'butterfly', firefly: 'fireflies', lamb: 'animal-sheep', fawn: 'animal-deer' };
check('every animal', missing([
  ...Object.keys(COMMON).map((k) => ELSEWHERE[k] || `animal-${k}`), ...eachPlace('animals', (I, k) => `animal-${k}`),
]));
check('every tree', missing(KINDS.map((k) => `tree-${k}`)));
check('every flower', missing(FLOWERS.map((f) => `flower-${f.id}`)));
check('every kind of boat', missing(['boat-steamer', 'boat-sail', 'boat-row',
  ...places.flatMap((I) => Object.keys(I.boats?.kinds || {}).map((k) => `boat-${k}`))]));

// the list, as it should stand in the document
const lines = GROUPS.flatMap((g) => {
  const shelved = g.entries.some((e) => e.shelf);
  const head = shelved ? ['| Thing | Where | What it does | Looks | Id |', '|---|---|---|---|---|']
    : ['| Thing | What it does | Looks | Id |', '|---|---|---|---|'];
  const rows = g.entries.map((e) => {
    const cells = [e.name, ...(shelved ? [e.shelf || 'Everywhere'] : []), (e.acts || []).filter(([, n]) => n !== 'A bit of everything').map(([, n]) => n).join(', '),
      e.looks?.length || 1, `\`${e.id}\``];
    return `| ${cells.join(' | ')} |`;
  });
  return [`### ${g.name} (${g.entries.length})`, '', ...head, ...rows, ''];
});
const list = `${START}\n\n**${ENTRIES.length} things, in ${GROUPS.length} groups.**\n\n${lines.join('\n')}\n${END}`;
const text = readFileSync(DOCUMENT, 'utf8').replaceAll('\r\n', '\n');
const from = text.indexOf(START), to = text.indexOf(END) + END.length;
if (process.argv.includes('--write')) writeFileSync(DOCUMENT, text.slice(0, from) + list + text.slice(to));
else check('the list in plans/CATALOGUE.md is up to date', text.slice(from, to) !== list
  && 'run node valley/test/catalogue.mjs --write');
process.exit(bad ? 1 : 0);
