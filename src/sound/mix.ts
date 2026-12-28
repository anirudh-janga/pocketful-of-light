import { smooth } from '../lib/numbers.ts';
// How much of each recording belongs to a place and an hour. Numbers only.
export type Bed = 'dawn' | 'day' | 'marsh' | 'night' | 'stream' | 'pines';
export const BEDS: readonly Bed[] = ['day', 'pines', 'stream', 'dawn', 'night', 'marsh'];
export interface Heard { hour: number; stars: number; toLake: number; toStream: number; high: number; time: number; inside: boolean }

export function mixOf({ hour, stars, toLake, toStream, high, time, inside }: Heard): Record<Bed, number> {
  const night = smooth(0.1, 0.5, stars);
  const awake = 1 - night;
  const low = smooth(40, 6, high);
  const shore = smooth(20, 0, toLake) * low;
  const run = smooth(11, 0.5, toStream) * low;
  const morning = smooth(4.3, 5.6, hour) * smooth(9.6, 7.8, hour);
  const evening = smooth(17, 18.6, hour) * smooth(21, 19.8, hour);
  const wall = inside ? 0.7 : 1;
  const m: Record<Bed, number> = {
    dawn: 0.85 * Math.max(morning, evening * 0.45) * awake, day: 0.9 * awake * (1 - 0.7 * morning), marsh: 0.75 * shore * awake,
    night: night * (0.16 + 0.5 * Math.max(shore, run * 0.5)), stream: 0.75 * run + 0.1 * shore,
    pines: 0.2 + 0.08 * Math.sin(time * 0.19) + 0.05 * Math.sin(time * 0.47) + 0.28 * smooth(8, 58, high),
  };
  for (const b of BEDS) m[b] *= wall;
  return m;
}
