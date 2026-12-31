import { clamp, hills, mix, noise, ridges, smooth, toLine } from '../lib/numbers.ts';
import type { Point } from '../lib/numbers.ts';
import type { MapPlan } from './types.ts';
// Firnmere, the first piece of the island: a lake with a small town beside it and one
// loop of railway round both. A glacier feeds the river from the north, two streams come down
// from the snow, and all of it leaves by the south. East is +x, south is +z.

const lake = (x: number, z: number): number => {
  const oval = Math.hypot((x - 6) / 43, (z - 1) / 26) - 1;
  return (oval + (hills(x / 24 + 4, z / 24 + 1) - 0.47) * 0.6) * 30;
};

/** The way the glacier and its river come down. */
const TROUGH: readonly Point[] = [[-60, -520], [-34, -330], [-20, -190], [-16, -100], [-8, -30]];
/** The way out to the south. */
const GAP: readonly Point[] = [[8, 20], [12, 90], [6, 180], [20, 420]];

const SNOUT = -150; // where the ice ends

function ice(x: number, z: number): number {
  if (z > SNOUT + 14) return 0;
  const { gap } = toLine(TROUGH, x, z);
  const wide = mix(13, 52, smooth(SNOUT, -420, z)) + (noise(x / 11, z / 11) - 0.5) * 9;
  const end = SNOUT + (noise(x / 5 + 7, z / 9) - 0.5) * 7 - (gap * gap) / 26;
  return smooth(wide, wide - 5, gap) * smooth(end + 1.2, end - 1.2, z);
}

function terrain(x: number, z: number): number {
  const shore = lake(x, z);
  if (shore < 0) return -3.6 * smooth(0, -14, shore) - 0.35 * smooth(0, -1.5, shore);
  const far = Math.hypot(x / 1.08, z);
  const meadow = 1.1 * smooth(0, 6, shore) + shore * 0.045;
  const rolling = (hills(x / 26 + 3, z / 26, 3) - 0.42) * 8 * smooth(5, 34, shore);
  const wall = smooth(92, 330, far + (noise(x / 40, z / 40) - 0.5) * 30);
  const south = toLine(GAP, x, z).gap;
  const pass = z > 0 ? smooth(16, 105, south) : 1;
  let h = Math.max(meadow + rolling, 0.35 * smooth(0, 3, shore));
  h = h * (1 - wall * 0.5) + wall * mix(0.12, 1, pass) * (34 + 150 * ridges(x + 30, z));
  if (z > 30) h = mix(Math.min(h, 1.1 + south * 0.06 - (z - 30) * 0.006), h, smooth(4, 34, south)); // the way out
  if (z < -26) { // a valley worn wide and round by the ice
    const { gap } = toLine(TROUGH, x, z);
    const up = -26 - z;
    const floor = 1 + up * 0.075 + Math.max(0, up - 118) * 0.19;
    const round = floor + Math.pow(gap / 26, 2.2) * 7 + rolling * 0.35 * smooth(120, 60, up);
    h = mix(h, Math.min(h, round), clamp(smooth(0, 30, up)));
    const thick = ice(x, z);
    if (thick > 0) { // the ice stands above the stones, and is cracked across
      const crack = Math.pow(noise(x / 9, z / 2.6 + noise(x / 7, 3) * 2), 3);
      h = Math.max(h, floor) + thick * (4.6 + smooth(0, 60, SNOUT - z) * 5 - gap * 0.05 - crack * 2.4);
    }
  }
  return h;
}

export const firnmere: MapPlan = {
  id: 'firnmere',
  name: 'Firnmere',
  wide: 360,
  terrain,
  ice,
  lake,
  streams: [
    { name: 'The Firn', half: 1.9, course: [[-19, -153], [-13, -132], [-22, -110], [-12, -88], [-19, -66], [-9, -48], [-11, -34], [-6, -22], [-3, -12]] },
    { name: 'Larch Beck', half: 0.9, course: [[166, -74], [138, -55], [116, -50], [98, -34], [80, -29], [68, -16], [56, -12], [46, -4], [38, 0]] },
    { name: 'Mill Brook', half: 0.8, course: [[-168, -84], [-140, -62], [-120, -58], [-98, -43], [-80, -40], [-64, -28], [-50, -26], [-38, -14], [-26, -8]] },
    { name: 'The Outwater', half: 2.3, leaves: true, course: [[9, 18], [11, 32], [18, 46], [9, 60], [6, 76], [15, 94], [8, 118], [10, 145], [4, 179]] },
  ],
  railway: [
    [-86, 26], [-74, 50], [-50, 68], [-20, 74], [12, 71], [44, 70], [72, 56], [90, 28], [92, -4], [80, -36],
    [54, -58], [22, -68], [-14, -70], [-46, -66], [-74, -48], [-88, -16],
  ],
  station: [-82, 37],
  halts: [{ name: 'East Shore Halt', at: [89.5, -15.5] }, { name: 'Glacier Halt', at: [-41, -67] }],
  landmark: [-52, 19],
  names: { lake: [13, 1], ice: [-33, -166] },
  lanes: [
    { name: 'Station Lane', homes: 4, course: [[-76, 32], [-68, 27], [-58, 24], [-48, 23], [-42, 20]] },
    { name: 'Shore Walk', homes: 5, course: [[-47, -20], [-48, -8], [-45, 4], [-44, 14], [-42, 20], [-35, 27], [-25, 33], [-14, 35], [-2, 35]] },
    { name: 'Meadow Lane', homes: 4, course: [[-68, 27], [-69, 14], [-66, 2], [-68, -10], [-64, -20]] },
    { name: 'South Lane', homes: 4, course: [[-58, 24], [-54, 34], [-46, 43], [-34, 49], [-20, 51], [-8, 50]] },
    { name: 'East Shore', homes: 2, course: [[-2, 35], [12, 38], [26, 35], [40, 30], [52, 20], [58, 8], [60, -4], [58, -20], [44, -34], [26,
      -38], [8, -36], [-8, -40], [-26, -34], [-40, -28], [-47, -20]] },
    { name: 'Halt Path', homes: 0, course: [[58, -6], [66, -10], [75, -8], [82, -11], [87, -10]] },
    { name: 'Glacier Path', homes: 0, course: [[-28, -33], [-31, -42], [-28, -52], [-32, -60], [-35, -65]] },
  ],
  views: [
    { id: 'arrive', name: 'The station', at: [-70, 25], look: [-10, -30] },
    { id: 'shore', name: 'South shore', at: [22, 32], look: [-14, -60] },
    { id: 'river', name: 'Where the river comes in', at: [2, -44], look: [-18, -150] },
    { id: 'town', name: 'Above the town', at: [-79, -6], look: [-46, 30] },
    { id: 'glacier', name: 'Under the glacier', at: [-6, -122], look: [-24, -190] },
  ],
};
