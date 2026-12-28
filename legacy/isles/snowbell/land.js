import { ss, mix, noise, fbm } from '../../util.js';
import { ridge, mound, stillWaters } from '../../lib/landforms.js';
// Snowbell: a high pass under deep snow, round a frozen lake. A glacier comes
// down to the line in the north, and the village keeps warm on the west side.
export const edge = () => 99; // no sea up here
export const lakes = [{ x: -2, z: 12, rx: 33, rz: 21, y: 1.6, ice: 1, calm: 0.05, lively: true }];
const wet = stillWaters(lakes);
export const runs = [{ name: 'melt', w: 1.0, pts: [[92, -112, 22], [84, -92, 17], [66, -76, 12], [50, -62, 8.7], [40, -46, 7.2], [36, -30, 5.2], [32, -14, 3.4], [27, 0, 1.7], [22, 5, 1.6]] }];
export const rail = [[-58, 6.6, 2], [-62, 5.8, 24], [-53, 5.2, 46], [-28, 4.8, 58], [6, 4.8, 61], [36, 5.2, 58], [59, 6.2, 45], [71, 7.4, 24], [70, 8.6, 0], [72, 9.8, -22], [58, 10.7, -42], [32, 11, -52], [6, 10.8, -46], [-20, 10.1, -44], [-43, 9, -36], [-55, 7.6, -18]];
// the glacier: 1 in the middle of the ice
export const glacier = (x, z) => ss(26, 6, Math.abs(x - 14 - (z + 80) * 0.2)) * ss(-58, -70, z);
export function base(x, z) {
  const q = wet(x, z).e, r0 = Math.hypot((x + 2) / 66, (z - 6) / 58);
  let h = 2.6 + ss(0, 30, q) * 3.4 + (fbm(x / 20 + 6, z / 20, 3) - 0.42) * 4.2 * ss(4, 20, q) + ss(20, -50, z) * 5.2 * ss(4, 26, q);
  h += ss(1, 1.9, r0) * (13 + 10 * fbm(x / 40 + 4, z / 40)) + 17 * mound(x, z, 98, 8, 42, 30) + 6 * mound(x, z, -96, 20, 30, 40);
  { const g = glacier(x, z), crack = Math.abs(noise(x / 9, z / 3.4 + x / 22) - 0.5); h = mix(h, 12.5 + ss(-64, -125, z) * 27 - ss(0.07, 0, crack) * 1.5, g); }
  h += (noise(x / 5, z / 5) - 0.5) * 0.7 * ss(3, 12, q); // drifts
  const r = Math.hypot(x / 150, z / 125), m = ss(0.84, 2.2, r); return m > 0 ? h * (1 - m * 0.4) + m * (54 + 128 * ridge(x + 60, z - 20)) : h;
}
export const paths = [
  { pts: [[-68, 40], [-71, 24], [-70, 8], [-66, -8], [-60, -28], [-48, -46]] },
  { pts: [[-71, 24], [-82, 26], [-92, 20], [-98, 8], [-94, -6], [-82, -12], [-68, -6]] },
  { pts: [[-46, 26], [-40, 36], [-20, 44], [4, 46], [26, 42], [42, 30], [48, 12]] },
  { pts: [[48, 12], [50, -8], [44, -26], [30, -38], [16, -40]] },
];
export const spots = [{ id: 'ice', name: 'The frozen lake', at: [-38, 34], look: [10, 0], pitch: 0.04 }, { id: 'cave', name: 'The ice cave', at: [16, -52], look: [14, -66], pitch: 0.12 }, { id: 'lane', name: 'Lantern lane', at: [-72, 28], look: [-90, 16], pitch: 0.08 }];
