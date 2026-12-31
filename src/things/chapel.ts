import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
import { door, roof, window } from './joinery.ts';
// The town's landmark: a white chapel with a clock and a tall shingled spire,
// seen from every part of the line.
export const chapel: Thing = {
  id: 'chapel', name: 'Lake chapel', group: 'Homes and buildings', place: 'Firnmere', solid: 2.5, size: { wide: 8.4, long: 19.5, high: 26 },
  recipe(_look, seed, level) {
    const s = new Shaper(seed, level);
    const white: Paint = { color: '#f3ecdc', kind: 'plaster' };
    const stone: Paint = { color: '#aaa294', kind: 'stone' };
    const wood: Paint = { color: '#6c4a35', kind: 'boards' };
    const shingle: Paint = { color: '#6e6f75', kind: 'shingle' };
    const frame: Paint = { color: '#cbbfa9', kind: 'rock' };
    const [wide, long, eaves, ridge] = [2.3, 3.7, 1.6, 2.75];

    s.frame(stand(0, 0, -0.9), () => {
      s.box([0, 0, 0], [wide + 0.14, 0.6, long + 0.14], stone);
      s.box([0, (0.3 + eaves) / 2, 0], [wide, eaves - 0.3, long], white);
      s.slab([[-wide / 2, eaves], [wide / 2, eaves], [0, ridge - 0.01]], -long / 2, long / 2, white);
      roof(s, { wide, long, eaves, ridge, side: 0.2, gable: 0.1, tiles: shingle, wood });
      for (const m of [1, -1]) {
        s.frame(stand(0, 0, 0, (m * Math.PI) / 2), () => {
          for (const x of [-1.2, -0.4, 0.4, 1.2]) arched(s, [x, 0.95, wide / 2 + 0.01], 0.24, 0.62, frame);
        });
      }
    });

    const [tower, top, z] = [1.36, 4.4, 1.35];
    s.box([0, 0, z], [tower + 0.16, 0.7, tower + 0.16], stone);
    s.box([0, (0.35 + top) / 2, z], [tower, top - 0.35, tower], white);
    s.level(2, () => {
      for (const y of [1.7, 3.05, top]) s.box([0, y, z], [tower + 0.1, 0.07, tower + 0.1], frame);
    });
    s.frame(stand(0, 0, z), () => {
      for (let k = 0; k < 4; k++) {
        s.frame(stand(0, 0, 0, (k * Math.PI) / 2), () => {
          clock(s, [0, 2.45, tower / 2]);
          arched(s, [0, 3.65, tower / 2 + 0.005], 0.42, 0.75, frame, true);
        });
      }
      door(s, [0, 0.35, tower / 2 + 0.01], 0.46, 0.85, { color: '#7a4a32', kind: 'boards' }, frame);
      window(s, [0, 1.95 - 0.55, tower / 2 + 0.01], 0.18, 0.2, { frame });
    });
    spire(s, top, z, tower, shingle);
    return { chapel: s.done() };
  },
  joins: {
    town(site) {
      const [x, z] = site.land.map.landmark;
      const y = site.land.level(x, z, 3.1) - 0.02;
      site.take(x, z, 3.4);
      site.mow(x, z, 7);
      site.put({ x, z, y, turn: Math.atan2(6 - x, -z), seed: 1 });
    },
  },
};

function arched(s: Shaper, [x, y, z]: readonly [number, number, number], w: number, h: number, frame: Paint, open = false): void {
  const outline = (g: number): [number, number][] => {
    const r = w / 2 + g;
    const pts: [number, number][] = [[x - r, y - h / 2 - g], [x + r, y - h / 2 - g]];
    for (let k = 0; k <= 8; k++) pts.push([x + Math.cos((k / 8) * Math.PI) * r, y + h / 2 - w / 2 + Math.sin((k / 8) * Math.PI) * r]);
    return pts;
  };
  s.level(2, () => {
    s.slab(outline(0.04), z - 0.02, z + 0.015, frame);
    s.slab(outline(0), z - 0.02, z + 0.025, open ? { color: '#3a3433' } : { color: '#7fa6b8', kind: 'glass' });
  });
  s.level(3, () => {
    if (open) {
      for (let k = 0; k < 6; k++) s.box([x, y - h * 0.4 + k * h * 0.13, z + 0.03], [w * 0.96, 0.02, 0.045], { color: '#7d634d', kind: 'boards' });
    } else {
      s.box([x, y, z + 0.03], [0.014, h * 0.96, 0.012], frame);
      for (const t of [-0.25, 0, 0.25]) s.box([x, y + h * t, z + 0.03], [w, 0.01, 0.01], frame);
    }
  });
}

function clock(s: Shaper, [x, y, z]: readonly [number, number, number]): void {
  const gold: Paint = { color: '#c99b3f', kind: 'metal' };
  s.level(2, () => {
    s.tube([x, y, z - 0.02], [x, y, z + 0.03], 0.36, 0.36, { color: '#33507a' }, 24);
    s.box([x + 0.05, y + 0.07, z + 0.04], [0.03, 0.2, 0.012], gold);
    s.box([x - 0.1, y, z + 0.045], [0.26, 0.026, 0.012], gold);
  });
  s.level(3, () => {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU;
      s.frame(stand(x + Math.sin(a) * 0.29, y + Math.cos(a) * 0.29, z + 0.035, 0, 1, 0, -a), () => s.box([0, 0, 0], [0.018, k % 3 ? 0.04 : 0.075, 0.01], gold));
    }
  });
}

/** Four sides at the foot, eight above, as real ones change. */
function spire(s: Shaper, top: number, z: number, wide: number, tiles: Paint): void {
  const ring = (y: number, r: number): [number, number, number][] => Array.from({ length: 8 }, (_, k) => {
    const a = ((k + 0.5) / 8) * TAU;
    return [Math.sin(a) * r, y, z + Math.cos(a) * r];
  });
  const rings = [ring(top + 0.02, wide * 0.72), ring(top + 0.5, wide * 0.46), ring(top + 3.6, 0.03)];
  for (let j = 0; j < 2; j++) {
    for (let k = 0; k < 8; k++) {
      const n = (k + 1) % 8;
      s.face([rings[j][k], rings[j][n], rings[j + 1][n], rings[j + 1][k]], tiles, [0, top + 1, z]);
    }
  }
  s.face([...rings[0]].reverse(), tiles);
  s.level(2, () => {
    s.ball([0, top + 3.66, z], [0.07, 0.07, 0.07], { color: '#d2a544', kind: 'metal' }, 10, 6);
    s.tube([0, top + 3.6, z], [0, top + 4.1, z], 0.014, 0.01, { color: '#d2a544', kind: 'metal' }, 6);
    s.box([0.1, top + 4, z], [0.24, 0.1, 0.012], { color: '#d2a544', kind: 'metal' }); // a weather vane
  });
}
