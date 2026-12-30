import { ENTRIES } from '../src/catalogue/entries.ts';
import { OLD_LINKS, moved } from '../src/catalogue/sketches.ts';
import { ADMITTED } from '../src/world/admitted.ts';
import { FIRST, LIST, faults, linksTo, read, unreconciled } from './catalogue-rows.ts';
import type { Baseline, Inventory, Row } from './catalogue-rows.ts';
import { must } from './say.ts';
// The list of the catalogue: one row for every entry, each with its stories in agenda, and
// nothing come or gone without a word about it. `npm run inventory` writes it again.
const now = read<Inventory>(LIST);
const first = read<Baseline>(FIRST);
const links = linksTo(OLD_LINKS, moved);
const wrong = (rows: readonly Row[]): string[] => faults(rows, ENTRIES, links);

for (const e of ENTRIES) must(`${e.id} has one row in ${LIST}`, now.rows.filter((r) => r.id === e.id).length === 1);
const found = [...wrong(now.rows), ...unreconciled(first, now)];
must(`${LIST} agrees with the catalogue (npm run inventory writes it again)`, !found.length, found.join('; '));
for (const r of now.rows) if (r.kind === 'thing') must(`${r.id} is let in as the list says`, ADMITTED[r.id] === r.stands);

// The first list is history: it never changes, whatever the catalogue does.
const many = (stands: string): number => first.rows.filter((r) => r.stands === stands).length;
must('the first list is the one from e29820d', first.revision === 'e29820d' && now.since === first.revision);
must('the first list has 201 rows, each once', first.rows.length === 201 && new Set(first.rows.map((r) => r.id)).size === 201);
must('13 were in the world, 6 were drawn and 182 were sketches', many('world') === 13 && many('drawing') === 6 && many('sketch') === 182);
must('34 more were land, sky and oddities, kept apart', first.others.length === 34 && !first.others.some((id) => first.rows.some((r) => r.id === id)));

// A list that is wrong is found out, by name. Each case is a copy of the list, spoilt in one way.
const spoil = (id: string, how: (r: Row) => Row[]): Row[] => now.rows.flatMap((r) => (r.id === id ? how(r) : [r]));
const already = wrong(now.rows);
const caught = (what: string, rows: readonly Row[], name: string): void => {
  const said = wrong(rows).filter((f) => !already.includes(f));
  must(`${what} is caught`, said.length > 0 && said.every((s) => s.includes(name)), said.join('; ') || 'nothing was said');
};
caught('a missing row', spoil('cow', () => []), 'cow');
caught('a row twice', spoil('light-mist', (r) => [r, r]), 'light-mist');
caught('a broken old link', spoil('platforms', (r) => [{ ...r, links: ['old-nothing'] }]), 'platforms');
caught('a row with no story', spoil('land-meadow', (r) => [{ ...r, study: undefined }]), 'land-meadow');
must('an old link that leads nowhere is caught', faults(now.rows, ENTRIES, new Map([...links, ['nowhere', ['old-cow']]])).join().includes('old-cow'));
