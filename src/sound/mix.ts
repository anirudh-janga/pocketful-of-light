import { mix, smooth } from '../lib/numbers.ts';
import type { Year } from './year.ts';
// How much of each recording belongs to a place and an hour. Numbers only.
export type Bed = 'dawn' | 'day' | 'marsh' | 'night' | 'stream' | 'pines';
const BEDS: readonly Bed[] = ['day', 'pines', 'stream', 'dawn', 'night', 'marsh'];
export interface Heard { hour: number; stars: number; toLake: number; high: number; time: number; inside: boolean
  /** how much running water reaches you, 0 to 1 */
  stream: number;
  /** how long you have sat still, 0 to 1: small sounds come forward, and the wind in the pines steps back */
  still?: number;
  /** who is there to be heard at this time of year */
  year: Year }

export function mixOf({ hour, stars, toLake, stream, high, time, inside, year, still = 0 }: Heard): Record<Bed, number> {
  const night = smooth(0.1, 0.5, stars);
  const awake = 1 - night;
  const low = smooth(40, 6, high);
  const shore = smooth(20, 0, toLake) * low;
  const morning = smooth(4.3, 5.6, hour) * smooth(9.6, 7.8, hour);
  const evening = smooth(17, 18.6, hour) * smooth(21, 19.8, hour);
  const wall = inside ? 0.7 : 1;
  const { birds, frogs, ice } = year;
  const m: Record<Bed, number> = {
    dawn: 0.85 * Math.max(morning, evening * 0.45) * awake * birds, day: 0.9 * awake * (1 - 0.7 * morning) * mix(0.3, 1, birds),
    marsh: 0.75 * shore * awake * birds,
    night: night * (0.16 + 0.5 * shore) * frogs, // they call from still water
    stream: 0.75 * stream * mix(1, 0.6, ice) + 0.1 * shore * (1 - ice),
    pines: 0.2 + 0.08 * Math.sin(time * 0.19) + 0.05 * Math.sin(time * 0.47) + 0.28 * smooth(8, 58, high),
  };
  for (const b of BEDS) m[b] *= wall * (b === 'pines' ? 1 - 0.4 * still : 1 + 0.15 * still);
  return m;
}

/** Which recording to fetch next: the loudest that belongs here and has not been asked for. */
export function nextBed(mix: Readonly<Record<Bed, number>>, asked: ReadonlySet<Bed>): Bed | null {
  const wanted = BEDS.filter((b) => mix[b] > 0.003 && !asked.has(b));
  return wanted.length ? wanted.reduce((a, b) => (mix[b] > mix[a] ? b : a)) : null;
}
