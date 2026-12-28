import type { Year } from '../core/thing.ts';
import { smooth } from '../lib/numbers.ts';
// Being about for only a part of the year: wild flowers, cattle, whoever sleeps the winter out.

/** 1 from the `first` season to the `last`, 0 in the others, and in between while one turns into the next. */
export function about(year: Year, first: number, last: number): number {
  const after = (((year.season - first) % 4) + 4) % 4; // how long since the first of them
  const long = last - first;
  if (after <= long) return 1;
  return smooth(0.65, 0.3, Math.min(after - long, 4 - after));
}
