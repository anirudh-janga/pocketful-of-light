import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import { along } from '../map/railway.ts';
import { tint } from './joinery.ts';
// Bridges find their own places: one wherever the railway crosses water, and a
// smaller wooden one wherever a lane does.
const SPANS = [{ name: 'Wide', open: 2.75, long: 15 }, { name: 'Narrow', open: 1.7, long: 12 }] as const;

export const bridge: Thing = {
  id: 'bridge', name: 'Stone railway bridge', group: 'Railway', looks: SPANS.map((q) => q.name), size: { long: 45, wide: 4 },
  recipe(look, seed, level) {
    const s = new Shaper(seed, level);
    const { open, long } = SPANS[look];
    const stone: Paint = { color: '#b5aa9a', kind: 'stone' };
    const cut: Paint = { color: '#c6bcab', kind: 'rock' };
    const [half, deck, spring, foot] = [0.62, -0.2, -1.5, -3.4];
    const rise = Math.min(1.02, open * 0.42);
    const arch = Array.from({ length: 17 }, (_, k): [number, number] => {
      const a = (k / 16) * Math.PI;
      return [Math.cos(a) * open, spring + Math.sin(a) * rise];
    });
    // walls, drawn along the line: turned so that the outline's x runs along the track
    s.frame(stand(0, 0, 0, Math.PI / 2), () => {
      for (const m of [-1, 1]) {
        s.slab([[m * open, foot], [m * long / 2, foot], [m * long / 2, deck], [m * open, deck]].sort((a, b) => order(a, b, m)) as [number, number][],
          -half, half, stone);
      }
      for (let k = 0; k < 16; k++) { // the spandrels above the arch, and its underside
        const [a, b] = [arch[k], arch[k + 1]];
        s.slab([[b[0], b[1]], [a[0], a[1]], [a[0], deck], [b[0], deck]], -half, half, stone);
        s.level(2, () => {
          const mid = Math.PI * ((k + 0.5) / 16);
          const [x, y] = [Math.cos(mid) * (open + 0.09), spring + Math.sin(mid) * (rise + 0.09)];
          const turn = Math.atan2(Math.cos(mid) * rise, -Math.sin(mid) * open);
          const width = Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.96;
          const shade = tint(cut.color, k % 2 ? -0.05 : 0.05);
          s.frame(stand(x, y, 0, 0, 1, 0, turn), () => s.box([0, 0, 0], [width, 0.24, half * 2 + 0.06], { ...cut, color: shade }));
        });
      }
      for (const m of [-1, 1]) {
        s.box([0, deck + 0.07, m * half], [long, 0.2, 0.12], stone);
        s.level(2, () => s.box([0, deck + 0.19, m * half], [long + 0.08, 0.05, 0.18], cut));
        s.level(3, () => {
          for (let k = 0; k < long / 0.5; k++) s.box([-long / 2 + 0.25 + k * 0.5, deck - 0.06, m * (half + 0.03)], [0.09, 0.07, 0.1], cut);
        });
        for (const n of [-1, 1]) {
          s.level(2, () => { // piers that part the water
            s.box([n * (open + 0.3), (foot + spring) / 2, m * half], [0.62, spring - foot, 0.2], stone);
            s.box([n * (open + 0.28), spring + 0.02, m * (half + 0.02)], [0.7, 0.09, 0.26], cut);
          });
        }
      }
    });
    return { bridge: s.done() };
  },
  joins: {
    railway(site) {
      const r = site.land.railway;
      r.crossings.forEach((c) => {
        const p = along(r, (c.at / r.x.length) * r.length);
        const small = c.to - c.from < 19;
        site.put({ x: p.x, z: p.z, at: stand(p.x, p.y, p.z, p.turn, 1, -p.climb), look: small ? 1 : 0, seed: 1 });
        const [dx, dz, h] = [Math.sin(p.turn), Math.cos(p.turn), 7];
        site.deck({ a: [p.x - dx * h, p.y - 0.12, p.z - dz * h], b: [p.x + dx * h, p.y - 0.12, p.z + dz * h], half: 0.6 });
      });
    },
  },
};
/** Keeps a four-sided outline against the clock on either side. */
const order = (a: readonly number[], b: readonly number[], m: number): number => {
  const turn = (p: readonly number[]): number => Math.atan2(p[1] + 1.8, p[0] - m * 4.6);
  return turn(a) - turn(b);
};

export const footbridge: Thing = {
  id: 'footbridge', name: 'Wooden footbridge', group: 'Yards and lanes', looks: ['Long', 'Short'], size: { long: 21, wide: 3.6 },
  recipe(look, seed, level) {
    const s = new Shaper(seed, level);
    const wood: Paint = { color: '#93704e', kind: 'boards' };
    const dark: Paint = { color: '#6f5440', kind: 'boards' };
    const half = look === 0 ? 3.5 : 2.2;
    const arch = (z: number): number => 0.3 * (1 - (z / half) ** 2);
    const n = Math.round(half / 0.35);
    for (let k = -n; k < n; k++) { // two beams, bending gently over the water
      const [a, b] = [(k / n) * half, ((k + 1) / n) * half];
      const lean = Math.atan2(arch(b) - arch(a), b - a);
      s.frame(stand(0, (arch(a) + arch(b)) / 2, (a + b) / 2, 0, 1, -lean), () => {
        const long = Math.hypot(b - a, arch(b) - arch(a)) + 0.01;
        s.box([0, -0.02, 0], [0.86, 0.04, long], wood);
        for (const m of [-1, 1]) {
          s.box([m * 0.36, -0.1, 0], [0.08, 0.14, long], dark);
          s.box([m * 0.42, 0.34, 0], [0.045, 0.04, long], wood);
          s.level(2, () => s.box([m * 0.42, 0.18, 0], [0.025, 0.035, long], wood));
        }
        s.level(3, () => {
          for (let j = 0; j < 4; j++) s.box([0, 0.006, long * ((j + 0.5) / 4 - 0.5)], [0.88, 0.02, long / 4 - 0.012], { ...wood,
            color: tint(wood.color, ((j * 7 + k * 5) % 5) * 0.04 - 0.08) });
        });
      });
      s.level(2, () => {
        if ((k + n) % 2) return;
        for (const m of [-1, 1]) s.box([m * 0.42, arch(a) + 0.13, a], [0.05, 0.5, 0.05], dark);
      });
    }
    return { footbridge: s.done() };
  },
  joins: {
    town(site) {
      for (const f of site.land.fords) {
        const long = f.half > 1.3;
        const half = long ? 3.5 : 2.2;
        const [dx, dz] = [Math.sin(f.turn), Math.cos(f.turn)];
        const y = Math.max(site.land.at(f.x - dx * half, f.z - dz * half), site.land.at(f.x + dx * half, f.z + dz * half)) + 0.03;
        site.take(f.x, f.z, half + 0.4);
        site.put({ x: f.x, z: f.z, y, turn: f.turn, look: long ? 0 : 1, seed: 1 });
        site.deck({ a: [f.x - dx * half, y, f.z - dz * half], b: [f.x, y + 0.3, f.z], half: 0.45 });
        site.deck({ a: [f.x, y + 0.3, f.z], b: [f.x + dx * half, y, f.z + dz * half], half: 0.45 });
      }
    },
  },
};
