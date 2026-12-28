import { things } from '../things/index.ts';
import { entryOf } from './crowded.ts';
import type { Entry } from './entry.ts';
import { LANDS } from './lands.ts';
import { OLD } from './old.ts';
import { skies } from './skies.ts';
import { workings } from './workings.ts';
// Everything there is, in the order it is listed. A thing put in src/things/index.ts is here at once.
const all = things();
export const ENTRIES: readonly Entry[] = [...all.all().map(entryOf), ...LANDS, ...skies(all), ...workings(all), ...OLD];
const seen = new Set<string>();
for (const { id } of ENTRIES) {
  if (seen.has(id)) throw new Error(`two entries are called ${id}`);
  seen.add(id);
}
export const GROUPS: readonly { name: string; entries: readonly Entry[] }[] = [...new Set(ENTRIES.map((e) => e.group))]
  .map((name) => ({ name, entries: ENTRIES.filter((e) => e.group === name) }));
