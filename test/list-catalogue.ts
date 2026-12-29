import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { ENTRIES } from '../src/catalogue/entries.ts';
import { OLD_LINKS, moved } from '../src/catalogue/sketches.ts';
import { FIRST, LIST, faults, linksTo, read, rowOf, unreconciled } from './catalogue-rows.ts';
import type { Baseline, Inventory, Row } from './catalogue-rows.ts';
// npm run inventory: writes the list of the catalogue again. What the catalogue can say is taken
// from it. Stories, faults and changes are written by hand and kept as they are.
const old = read<Inventory>(LIST);
const byHand = new Map(old.rows.map(({ id, study, drawing, check, defects }) => [id, { study, drawing, check, defects }]));
const links = linksTo(OLD_LINKS, moved);
const rows: Row[] = ENTRIES.map((e) => ({ ...rowOf(e, links.get(e.id) ?? []), ...byHand.get(e.id) }));
const revision = execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { encoding: 'utf8' }).slice(0, 7);
const { about, since, changes } = old;
const now: Inventory = { about, revision, since, changes, rows };
const head = JSON.stringify({ about, revision, since }, null, 1).slice(0, -2);
const lines = (list: readonly unknown[]): string => list.map((x) => `  ${JSON.stringify(x)}`).join(',\n');
fs.writeFileSync(LIST, `${head},\n "changes": [\n${lines(changes)}\n ],\n "rows": [\n${lines(rows)}\n ]\n}\n`);
const kept = new Set(rows.map((r) => r.id));
for (const id of byHand.keys()) if (!kept.has(id)) console.log(`${id} was taken out of the list`);
for (const f of [...faults(rows, ENTRIES, links), ...unreconciled(read<Baseline>(FIRST), now)]) console.log(`to do: ${f}`);
console.log(`${rows.length} rows, from main at ${revision}`);
