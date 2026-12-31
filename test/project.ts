import fs from 'node:fs';
import path from 'node:path';
import { BUILDING } from '../src/core/lifecycle.ts';
import { LIKENESS, credits } from '../src/catalogue/likeness.ts';
import { ODDITIES } from '../src/catalogue/oddities.ts';
import { must } from './say.ts';
// The rules of the project itself: who may know about whom, and what is written down.
const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true })
  .flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
const own = files('src').filter((f) => f.endsWith('.ts'));

/** Each folder, and the ones it may use besides itself. */
const MAY: Record<string, readonly string[]> = {
  lib: [], style: ['lib'], core: ['lib', 'world', 'style'], map: ['lib', 'core', 'style'], abilities: ['lib', 'core'],
  things: ['lib', 'core', 'map', 'abilities', 'world'], world: ['lib', 'core', 'map'],
  detail: ['lib', 'core', 'things'], draw: ['lib', 'core', 'map', 'detail', 'world', 'style'], sound: ['lib'],
  player: ['lib', 'core', 'map', 'world', 'things', 'draw', 'style'], page: ['player', 'world'], atlas: ['lib', 'map', 'world'],
  catalogue: ['lib', 'core', 'map', 'abilities', 'things', 'world', 'detail', 'draw', 'style', 'legacy', 'references'],
};
const CORE_TYPES_ONLY = /import type .*from '\.\.\/world\//;
for (const f of own) {
  const folder = f.split('/')[1];
  const text = fs.readFileSync(f, 'utf8');
  if (folder in MAY) {
    for (const [line, from] of text.matchAll(/^.*from '(\.[^']+)';$/gm)) {
      const to = path.relative('.', path.resolve(path.dirname(f), from)).split(path.sep);
      const used = to[0] === 'src' ? to[1] : to[0];
      const ok = used === folder || (MAY[folder].includes(used) && (folder !== 'core' || used !== 'world' || CORE_TYPES_ONLY.test(line)));
      must(`${f} may use ${used}`, ok);
    }
  }
  if (!['draw', 'style', 'catalogue', 'player'].includes(folder) && f !== 'src/main.ts') must(`${f} does not need the drawing library`, !/from 'three/.test(text));
  text.split('\n').forEach((l, k) => must(`${f}:${k + 1} is short enough`, l.length <= 160, `${l.length}`));
}
for (const o of ODDITIES) {
  for (const f of [...o.where, ...(o.check ? [o.check] : [])]) must(`${o.id} names a file that exists: ${f}`, fs.existsSync(f));
  must(`${o.id} is shown in the catalogue`, new RegExp(`^    ${o.id}: \\{`, 'm').test(fs.readFileSync('src/catalogue/workings.ts', 'utf8')));
}

// ---- photographs: each is credited, and each one named is there
const credited = credits(fs.readFileSync('references/README.md', 'utf8'));
const photos = files('references').filter((f) => f.endsWith('.jpg')).map((f) => f.slice('references/'.length, -4));
for (const p of photos) must(`${p} is credited in references/README.md`, credited.has(p));
for (const p of credited.keys()) must(`the credited photograph ${p} is there`, photos.includes(p));
for (const [id, names] of Object.entries(LIKENESS)) for (const p of names) must(`${id} is held against a photograph that is there: ${p}`, credited.has(p));

// ---- films: each is credited and taught us something, and none is kept here or used by the game
interface Film { by: string; licence: string; page: string; file: string; learned: string[] }
const films = JSON.parse(fs.readFileSync('references/films.json', 'utf8')) as Record<string, Film>;
for (const [id, f] of Object.entries(films)) {
  must(`the film ${id} says whose it is, and where`, !!f.by && [f.page, f.file].every((to) => to.startsWith('https://')));
  must(`the film ${id} may be shared`, /^(Public domain|CC0|CC BY(-SA|-NC-SA)? \d\.\d)$/.test(f.licence), f.licence);
  must(`the film ${id} taught us something`, f.learned.length > 0);
}
const isFilm = /\.(mp4|mov|webm|ogv|mpe?g|avi|m4v)$/i;
for (const f of ['src', 'public', 'references'].flatMap(files)) must(`${f} is not a film`, !isFilm.test(f));
for (const f of own) must(`${f} does not read the list of films`, !fs.readFileSync(f, 'utf8').includes('films.json'));

// ---- the documents speak of the game as it is: links lead somewhere, and files they name exist
for (const f of ['AGENTS.md', 'README.md']) {
  const text = fs.readFileSync(f, 'utf8');
  for (const [, to] of text.matchAll(/\]\((?!http)([^)#]+)/g)) must(`${f} links to ${to}`, fs.existsSync(to));
  for (const [, to] of text.matchAll(/`((?:src|test|check|legacy|maps|references)\/[\w./-]*)`/g)) must(`${f} names ${to}`, fs.existsSync(to));
}
const guide = fs.readFileSync('AGENTS.md', 'utf8');
for (const [, to] of guide.matchAll(/^(src\/\w+\/) /gm)) must(`AGENTS.md lists ${to}, which is there`, fs.existsSync(to));
for (const d of fs.readdirSync('src', { withFileTypes: true })) {
  if (d.isDirectory()) must(`AGENTS.md lists src/${d.name}/`, guide.includes(`\nsrc/${d.name}/ `));
}
for (const moment of BUILDING) must(`AGENTS.md names the moment ${moment}`, guide.includes(`\`${moment}\``));
