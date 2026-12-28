import { ss, mix, noise, fbm } from '../../util.js';
import { ridge, mound, toLine, rolling } from '../../lib/landforms.js';
import { fields } from '../../lib/fields.js';
// Windmere: green land as flat as a table, cut by straight canals, with a round
// mere for sailing. The only hills are the dunes behind it, and one the line runs under.
const CANALS = [[[[-116, 8], [24, 8]], 3.3], [[[-22, -92], [-22, 8]], 2.5], [[[36, 24], [36, 98]], 2.5], [[[-116, 82], [84, 82]], 2.4], [[[-96, -84], [58, -84]], 2.4]];
export const edge = (x, z) => { let e = (Math.hypot((x - 38) / 21, (z - 10) / 17) - 1) * 17 + (fbm(x / 8 + 5, z / 8) - 0.47) * 3; for (const [p, w] of CANALS) e = Math.min(e, toLine(p, x, z) - w); return e; };
export const rail = [[-62, 2.1, -4], [-63, 2.1, 20], [-56, 2.1, 41], [-36, 2.2, 53], [-10, 2.3, 57], [16, 2.3, 57], [44, 2.3, 53], [66, 2.4, 38], [76, 2.6, 16], [76, 2.8, -8], [68, 2.8, -28], [48, 2.7, -42], [20, 2.5, -48], [-12, 2.4, -48], [-42, 2.3, -42], [-57, 2.2, -25]];
export function base(x, z) {
  const e = edge(x, z); if (e < 0) return -0.5 - 1.9 * ss(0, -1.6, e);
  let h = 0.98 + (noise(x / 13, z / 13) - 0.5) * 0.35 * ss(2, 6, e) + 1.3 * ss(5, 2, Math.abs(z + 62)) * ss(-104, -94, x) * ss(44, 34, x); // the dyke where the mills stand
  h += 12 * mound(x, z, 78, 0, 27, 24);
  const r = Math.hypot(x / 150, z / 125), m = ss(0.92, 2.2, r) * ss(2, 9, e); return h + m * Math.max(0, 5 + rolling(x, z, 30, 9) + 26 * ridge(x * 0.8, z * 0.8) * ss(1.2, 2.6, r)) + mix(0, 1, m) * 0.3;
}
// what the farmers have sown
const REDS = ['red', 'red', 'gold', 'pink', 'white', 'plum'], SUN = ['gold', 'pink', 'red', 'plum', 'white', 'pink'];
export const sown = fields([
  { x: -26, z: 70, w: 74, d: 15, sown: REDS, band: 4 }, { x: 62, z: 70, w: 40, d: 15, sown: SUN, band: 3.6 }, { x: -88, z: 34, w: 34, d: 34, turn: Math.PI / 2, sown: SUN, band: 3.6 }, { x: -89, z: -24, w: 42, d: 36, turn: Math.PI / 2, sown: REDS, band: 4.2 },
  { x: 6, z: 40, w: 44, d: 14, sown: SUN, band: 3 }, { x: 16, z: -31, w: 40, d: 13, turn: 0, sown: REDS, band: 3.4 }, { x: 16, z: -72, w: 60, d: 12, sown: SUN, band: 4 }, { x: -64, z: -72, w: 56, d: 12, sown: SUN, band: 4 },
]);
export const paths = [
  { pts: [[-54, 1.6], [-40, 2.2], [-27, 2.4], [-17, 2.4], [0, 2.4], [12, 2.2]] }, { pts: [[-54, 14], [-40, 13.8], [-20, 13.8], [0, 13.8], [14, 14.2]] }, { pts: [[-6, -34], [-6, -14], [-6, 2], [-6, 14], [-6, 28]] }, { pts: [[-16.6, -40], [-16.8, -20], [-16.8, 0]] }, { pts: [[-94, -58], [-60, -57.6], [-26, -57.6], [0, -57.6], [36, -58]] }, { pts: [[-40, 13.8], [-41, 28], [-40, 42]] },
];
export const spots = [{ id: 'quay', name: 'The canal side', at: [-34, 13], look: [-6, 7], pitch: 0.06 }, { id: 'mills', name: 'Under the sails', at: [-30, -52], look: [6, -62], pitch: 0.12 }, { id: 'fields', name: 'The tulip fields', at: [-30, 64], look: [0, 72], pitch: 0 }];
