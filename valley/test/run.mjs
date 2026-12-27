// npm test: every check that needs no browser, all at once. Name places to test only those.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import './browserless.mjs';
const { ISLES } = await import('../src/isles/here.js'), here = (n) => fileURLToPath(new URL(n, import.meta.url)), only = process.argv.slice(2), loud = only.length > 0;
const jobs = (only.length ? only : Object.keys(ISLES)).map((id) => [here('place.mjs'), id]); if (!only.length) jobs.unshift([here('island.mjs')], [here('catalogue.mjs')], [here('../../node_modules/eslint/bin/eslint.js'), here('../src')]);
let bad = 0; const work = async () => { for (let j; (j = jobs.shift()); ) await new Promise((done) => { let out = ''; const p = spawn(process.execPath, j); p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (c) => { if (c) bad++; const say = loud || c ? out.split('\n').filter((l) => loud || !l.startsWith('pass')) : out.split('\n').filter((l) => / of line$/.test(l)); console.log(say.join('\n').trim()); done(); }); }); };
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, work)); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
