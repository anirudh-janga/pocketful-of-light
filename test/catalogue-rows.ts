import fs from 'node:fs';
import type { Entry } from '../src/catalogue/entry.ts';
// What the list of the catalogue must hold, worked out from the catalogue itself. Pure: it is
// handed the entries and the list, so that it can be tried on broken copies too.
export type Kind = 'thing' | 'sketch' | 'land' | 'sky' | 'oddity' | 'family' | 'planted';
export interface Row {
  id: string;
  name: string;
  group: string;
  kind: Kind;
  /** let in, drawn but not let in, or a sketch. Land, sky, families, a planted garden and oddities are never let in or kept out */
  stands: 'world' | 'drawing' | 'sketch' | null;
  looks: readonly string[];
  acts: readonly string[];
  /** links from before that lead here */
  links: readonly string[];
  /** where it is described today, for what is made better in place under the same id */
  inPlace?: string;
  /** the stories in agenda: a study and a drawing, or for an oddity one that checks it */
  study?: string;
  drawing?: string;
  check?: string;
  /** known faults, each with the story that mends it */
  defects?: readonly { story: string; what: string }[];
}
export interface Change { id: string; how: 'added' | 'removed' | 'renamed'; to?: string; pull: string; why: string }
export interface Inventory { about: string; revision: string; since: string; changes: readonly Change[]; rows: readonly Row[] }
export interface Baseline { about: string; revision: string; rows: readonly { id: string; stands: string }[]; others: readonly string[] }

export const LIST = 'test/catalogue-inventory.json';
export const FIRST = 'test/catalogue-baseline.json';
export const read = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;

const STORY = /^POL-\d+$/;
const SOURCE: Readonly<Partial<Record<Kind, string>>> = {
  land: 'src/catalogue/lands.ts', sky: 'src/catalogue/skies.ts', family: 'src/catalogue/pond.ts',
  planted: 'src/catalogue/gardens.ts',
};

export function kindOf(e: Entry): Kind {
  if (e.stands) return e.stands === 'sketch' ? 'sketch' : 'thing';
  if (e.id.startsWith('odd-')) return 'oddity';
  if (e.id.endsWith('-family')) return 'family';
  if (e.id.endsWith('-planted')) return 'planted';
  return e.id.startsWith('land-') ? 'land' : 'sky';
}
/** All of a row that the catalogue itself can say. */
export function rowOf(e: Entry, links: readonly string[]): Row {
  const kind = kindOf(e);
  const inPlace = SOURCE[kind];
  return {
    id: e.id, name: e.name, group: e.group, kind, stands: e.stands ?? null, looks: e.looks ?? [], acts: (e.acts ?? []).map(([id]) => id),
    links, ...(inPlace ? { inPlace } : {}),
  };
}
/** Every old link that `moved` knows, by the entry it leads to. */
export function linksTo(old: readonly string[], moved: (id: string) => string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const link of old) {
    const to = moved(link);
    if (to !== link) out.set(to, [...(out.get(to) ?? []), link]);
  }
  return out;
}

const twice = (ids: readonly string[]): string[] => [...new Set(ids.filter((id, k) => ids.indexOf(id) !== k))];

/** Everything wrong with the list, each with the id it is about. */
export function faults(rows: readonly Row[], entries: readonly Entry[], links: ReadonlyMap<string, readonly string[]>): string[] {
  const out = twice(rows.map((r) => r.id)).map((id) => `${id} has more than one row`);
  out.push(...twice(entries.map((e) => e.id)).map((id) => `${id} is in the catalogue more than once`));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const known = new Set(entries.map((e) => e.id));
  for (const e of entries) {
    const row = byId.get(e.id);
    if (!row) {
      out.push(`${e.id} has no row`);
      continue;
    }
    for (const [k, v] of Object.entries(rowOf(e, links.get(e.id) ?? []))) {
      const said = row[k as keyof Row];
      if (JSON.stringify(said) !== JSON.stringify(v)) out.push(`${e.id}: ${k} is ${JSON.stringify(v)}, the list says ${JSON.stringify(said)}`);
    }
  }
  for (const [to, old] of links) if (!known.has(to)) out.push(`the old link ${old.join(', ')} leads to ${to}, which is not in the catalogue`);
  for (const r of rows) {
    if (!known.has(r.id)) out.push(`${r.id} is in the list and not in the catalogue`);
    for (const link of r.links) {
      if (known.has(link) || !links.get(r.id)?.includes(link)) out.push(`the old link ${link} does not lead to ${r.id}`);
    }
    const wanted = r.kind === 'oddity' ? [r.check] : [r.study, r.drawing];
    if (!wanted.every((s) => s && STORY.test(s))) out.push(`${r.id} has no ${r.kind === 'oddity' ? 'story that checks it' : 'study and drawing story'}`);
    for (const d of r.defects ?? []) if (!STORY.test(d.story) || !d.what) out.push(`${r.id} has a fault with no story`);
  }
  return out;
}

/** What does not add up between the first list, the changes since, and the list now. */
export function unreconciled(first: Baseline, now: Inventory): string[] {
  const ids = new Set([...first.rows.map((r) => r.id), ...first.others]);
  const out: string[] = [];
  for (const c of now.changes) {
    if (c.how === 'added') {
      if (ids.has(c.id)) out.push(`${c.id} was added, but was there already`);
      ids.add(c.id);
      continue;
    }
    if (!ids.delete(c.id)) out.push(`${c.id} was ${c.how}, but was not there`);
    if (c.how === 'renamed') {
      if (c.to) ids.add(c.to);
      else out.push(`${c.id} was renamed to nothing`);
    }
  }
  const rows = new Set(now.rows.map((r) => r.id));
  for (const id of rows) if (!ids.has(id)) out.push(`${id} is new since ${first.revision}, and no change says so`);
  for (const id of ids) if (!rows.has(id)) out.push(`${id} is gone since ${first.revision}, and no change says so`);
  return out;
}
