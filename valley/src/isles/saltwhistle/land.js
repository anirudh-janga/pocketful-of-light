import { ss, mix, noise, fbm } from '../../util.js';
import { ridge, mound, rolling, stillWaters } from '../../lib/landforms.js';
// Saltwhistle: open sea to the north and west, with stacks and an arch standing
// in it. A tidal lagoon lies behind the beach, and green downs rise to the south.
export function edge(x, z) {
  const north = z + 37 + (noise(x / 17 + 4, 2) - 0.5) * 13 - 10 * ss(48, 86, x) , west = x + 50 + 46 * ss(20, 66, z) + (noise(3, z / 15 + 8) - 0.5) * 8, lagoon = (Math.hypot((x + 10) / 27, (z + 2) / 15) - 1) * 15, gut = Math.max(Math.abs(x + 28 + z * 0.1) - 5, z + 6);
  return Math.min(north, west, lagoon, gut) + (fbm(x / 7 + 9, z / 7) - 0.47) * 3.4;
}
export const lakes = [[30, -29, 2.6, 1.7], [37, -24, 1.9, 1.5], [22, -25, 1.8, 1.3], [44, -31, 2.2, 1.5], [6, -27, 2, 1.4]].map(([x, z, rx, rz]) => ({ x, z, rx, rz, y: 0.75, lively: true, calm: 0.05 }));
const pools = stillWaters(lakes);
export const rail = [[-60, 3.6, -2], [-61, 3.7, 18], [-55, 4.2, 40], [-36, 5, 53], [-10, 5.6, 57], [18, 5.8, 56], [44, 5.6, 51], [65, 5.2, 36], [74, 4.9, 14], [74, 4.5, -8], [65, 4.1, -28], [46, 3.7, -42], [20, 3.5, -49], [-10, 3.5, -50], [-38, 3.5, -43], [-55, 3.5, -24]];
export function base(x, z) {
  const e = edge(x, z); if (e < 0) return -3.4 * ss(0, -15, e) - 0.5 * ss(0, -1.6, e) - 0.35 * ss(0, -0.4, e);
  let h = 0.75 * ss(-0.2, 3, e) + 0.6 * ss(3, 12, e); // the beach
  h += (Math.abs(noise(x / 8 + 3, z / 11) - 0.5) * -3 + 1.7) * ss(8, 15, e) * ss(34, 16, z) + 5 * ss(20, 58, z) * ss(5, 20, e) + rolling(x, z, 26, 5) * ss(12, 26, e); // dunes, then the downs
  h += 17 * mound(x, z, 82, 0, 30, 30) * ss(0, 7, e) + 9 * mound(x, z, -8, 92, 60, 26) + 6 * mound(x, z, -78, 74, 30, 20) * ss(0, 8, e);
  const r = Math.hypot(x / 150, z / 125), m = ss(0.95, 2.3, r) * ss(0, 40, e); h += m * (6 + 44 * ridge(x * 0.6, z * 0.6 + 40)); return mix(h, Math.min(h, 0.95), ss(10, 0.8, pools(x, z).e));
}
export const paths = [
  { pts: [[-42, 24], [-34, 18], [-20, 17.5], [-4, 18], [12, 15], [22, 6], [24, -6], [20, -16]] }, { pts: [[20, -16], [34, -18], [48, -24]] }, { pts: [[-34, 18], [-32, 34], [-20, 44]] }, { pts: [[12, 15], [24, 26], [30, 40]] },
];
export const spots = [{ id: 'beach', name: 'The long beach', at: [10, -30], look: [12, -74], pitch: 0.04 }, { id: 'lagoon', name: 'The lagoon', at: [-2, 17], look: [-14, -4], pitch: 0 }, { id: 'downs', name: 'The downs', at: [-24, 72], look: [0, -40], pitch: -0.06 }];
