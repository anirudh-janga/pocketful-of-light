import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
// A lantern on a post, beside the lanes.
export const lamp: Thing = {
  id: 'lamp', name: 'Lane lantern', group: 'Round the houses', size: { high: 3.3, wide: 0.6 },
  recipe(_look, seed, level) {
    const s = new Shaper(seed, level);
    const iron: Paint = { color: '#3b4440', kind: 'metal' };
    s.tube([0, -0.1, 0], [0, 0.86, 0], 0.022, 0.016, iron, 8);
    s.box([0, 0.96, 0], [0.09, 0.13, 0.09], { color: '#f2dfae', kind: 'lamp' });
    s.level(2, () => {
      s.tube([0, 0, 0], [0, 0.14, 0], 0.045, 0.024, iron, 8);
      s.tube([0, 1.03, 0], [0, 1.1, 0], 0.085, 0.012, iron, 4);
      s.box([0, 0.885, 0], [0.11, 0.014, 0.11], iron);
      for (const x of [-1, 1]) for (const z of [-1, 1]) s.box([x * 0.048, 0.96, z * 0.048], [0.01, 0.14, 0.01], iron);
    });
    s.level(3, () => {
      s.ball([0, 1.11, 0], [0.015, 0.018, 0.015], iron, 8, 6);
      s.tube([-0.09, 0.8, 0], [0.09, 0.8, 0], 0.007, 0.007, iron, 6);
      for (const y of [0.2, 0.62]) s.tube([0, y, 0], [0, y + 0.018, 0], 0.028, 0.028, iron, 10);
    });
    return { lamp: s.done() };
  },
  joins: {
    town(site) {
      const { land } = site;
      for (const lane of land.lanes) {
        for (let i = 6, side = 1; i < lane.line.length - 1; i += 19, side = -side) {
          const [a, b] = [lane.line[i], lane.line[i + 1]];
          const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const [x, z] = [a[0] - ((b[1] - a[1]) / d) * side * 0.95, a[1] + ((b[0] - a[0]) / d) * side * 0.95];
          if (land.gap(land.toWater, x, z) < 1 || land.gap(land.toRail, x, z) < 2 || !site.free(x, z, 0.2)) continue;
          site.take(x, z, 0.3);
          site.put({ x, z, seed: 1 });
        }
      }
    },
  },
};
