import fs from 'node:fs';
import path from 'node:path';
import { BUILDING } from '../src/core/lifecycle.ts';
import { ODDITIES } from '../src/catalogue/oddities.ts';
import { things } from '../src/things/index.ts';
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
  player: ['lib', 'core', 'map', 'world', 'things', 'draw', 'style'], page: ['player', 'world'],
  catalogue: ['lib', 'core', 'map', 'abilities', 'things', 'world', 'detail', 'draw', 'style', 'legacy'],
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
const listed = fs.readFileSync('plans/CATALOGUE.md', 'utf8');
for (const t of things().all()) must(`${t.id} is in plans/CATALOGUE.md`, listed.includes(`\`${t.id}\``));

// ---- the plans speak of the game as it is: links lead somewhere, and files and objects they name exist
for (const f of files('plans')) {
  const text = fs.readFileSync(f, 'utf8');
  for (const [, to] of text.matchAll(/\]\((?!http)([^)#]+)/g)) must(`${f} links to ${to}`, fs.existsSync(path.join('plans', to)));
  for (const [, to] of text.matchAll(/`((?:src|test|check|legacy|maps)\/[\w./-]*)`/g)) must(`${f} names ${to}`, fs.existsSync(to));
  for (const [, id] of text.matchAll(/`((?:animal|boat|car|home|landmark|piece|room|train|tree|flower|old)-\w[\w-]*)[^`]*`/g)) {
    must(`${f} names ${id}`, listed.includes(`\`${id}\``));
  }
  must(`${f} does not lean on the first game's files`, !/valley\/|\b(fauna|walk|feet|track|main|camera|inside|shell|map|ground)\.js|fingerprint/.test(text));
}

// ---- so do the documents at the top
for (const f of ['ARCHITECTURE.md', 'AGENTS.md', 'README.md']) {
  const text = fs.readFileSync(f, 'utf8');
  for (const [, to] of text.matchAll(/\]\((?!http)([^)#]+)/g)) must(`${f} links to ${to}`, fs.existsSync(to));
  for (const [, to] of text.matchAll(/`((?:src|test|check|legacy|maps|plans)\/[\w./-]*)`/g)) must(`${f} names ${to}`, fs.existsSync(to));
}
const plan = fs.readFileSync('ARCHITECTURE.md', 'utf8');
for (const [, to] of plan.matchAll(/^(src\/\w+\/) /gm)) must(`ARCHITECTURE.md lists ${to}, which is there`, fs.existsSync(to));
for (const d of fs.readdirSync('src', { withFileTypes: true })) {
  if (d.isDirectory()) must(`ARCHITECTURE.md lists src/${d.name}/`, plan.includes(`\nsrc/${d.name}/ `));
}
for (const moment of BUILDING) must(`ARCHITECTURE.md names the moment ${moment}`, plan.includes(`\`${moment}\``));
