import { things } from '../things/index.ts';
import { entryOf } from './crowded.ts';
import type { Entry } from './entry.ts';
import { GARDENS } from './gardens.ts';
import { GROUP_ORDER, shelved } from './groups.ts';
import { LANDS } from './lands.ts';
import { PONDS } from './pond.ts';
import { SKETCHES } from './sketches.ts';
import { skies } from './skies.ts';
import { workings } from './workings.ts';
// Everything there is, in the order it is listed. A thing put in src/things/index.ts is here at once.
const all = things();
export const ENTRIES: readonly Entry[] = shelved([...all.all().map(entryOf), ...PONDS, ...GARDENS, ...LANDS, ...SKETCHES, ...skies(all), ...workings(all)]);
const seen = new Set<string>();
for (const { id, group, stands } of ENTRIES) {
  if (seen.has(id)) throw new Error(`two entries are called ${id}`);
  if (stands && !(GROUP_ORDER as readonly string[]).includes(group)) throw new Error(`${id} is in a group nobody knows: ${group}`);
  seen.add(id);
}
export const GROUPS: readonly { name: string; entries: readonly Entry[] }[] = [...new Set(ENTRIES.map((e) => e.group))]
  .map((name) => ({ name, entries: ENTRIES.filter((e) => e.group === name) }));
