import type { Shaper } from '../core/shape.ts';
import type { V3 } from '../lib/matrix.ts';
import { TAU, mix } from '../lib/numbers.ts';
import { BED } from './garden.ts';
import { GOLDEN, add, close, facing, leaf, plant, ribs, ring, round, stem } from './petals.ts';
import type { Plant } from './petals.ts';
// What climbs, towers or sprawls in a garden: runner beans, sunflowers and pumpkins.
// ---- runner beans: hazel poles tied in pairs over a long one, red blossom, and beans to pick
const [TIE, TOP] = [0.6, 0.67];
const POLES = [-0.21, -0.07, 0.07, 0.21];
export const FEET = [-0.2, 0.2].flatMap((x) => POLES.map((z): V3 => [x, 0, z + x * 0.045]));
export function bean({ s, d, at }: Plant): void {
  const wood = { color: '#9a7a56' };
  const side = Math.sign(at[0]);
  const over = (t: number): V3 => [mix(at[0], -side * 0.022, t), TOP * t, at[2]]; // it crosses its fellow a little below its top
  s.tube(add(over(0), [0, -0.03, 0]), over(1), 0.0075, 0.0055, wood, 5);
  for (let i = 0; i < 56; i++) {
    const t = (i + d.next()) / 58;
    const flower = i % 5 === 2 && t > 0.2;
    const size = flower ? d.between(0.016, 0.022) : d.between(0.026, 0.038);
    const [a, r] = [i * GOLDEN + d.between(-0.3, 0.3), size * d.between(0.5, 1.15)];
    s.leaf(add(over(Math.max(0.035, t)), round(a, r)), size, [Math.sin(a) + side * 0.4, 0.7, Math.cos(a)], flower ? 'blossom' : 'round', {
      color: flower ? d.pick(['#e2452f', '#ee6242']) : d.pick(['#5f9344', '#6fa34e', '#4f8239']), shade: mix(0.74, 1.08, r / 0.04),
      level: i % 3 ? 2 : 1, far: 1.4, sway: 0.5, year: 'evergreen',
    }, d.next() * TAU);
  }
  s.level(3, () => { // the shoot winds up its pole, always the same way round, and the beans hang from it
    const turn = (t: number): V3 => add(over(t), round(t * 26, 0.0095));
    for (let i = 0; i < 40; i++) s.tube(turn(i / 40), turn((i + 1) / 40), 0.0024, 0.0024, { color: '#7fa858' }, 4, false);
    for (let i = 0; i < 34; i++) { // broad leaves, one by one, over the rest
      const [t, a] = [(i + d.next()) / 35, i * GOLDEN];
      const size = d.between(0.022, 0.031);
      s.leaf(add(over(Math.max(0.05, t)), round(a, size * d.between(0.9, 1.15))), size, [Math.sin(a) + side * 0.4, 0.8, Math.cos(a)], 'single',
        { color: d.pick(['#74a852', '#669a49', '#82b45c']), sway: 0.5 }, d.next() * TAU);
    }
    for (let i = 0; i < 5; i++) {
      const from = turn(mix(0.3, 0.9, (i + d.next()) / 5));
      const end = add(from, round(i * GOLDEN, 0.014, -d.between(0.05, 0.075)));
      s.tube(from, end, 0.0034, 0.0022, { color: '#7fb04c' }, 5);
    }
  });
}
export function ridge(s: Shaper): void {
  s.tube([0, TIE + 0.022, 0.03 - BED.half], [0, TIE + 0.018, BED.half - 0.03], 0.007, 0.006, { color: '#8b6d4b' }, 5);
  s.level(2, () => { for (const z of POLES) s.tube([0, TIE + 0.005, z - 0.006], [0, TIE + 0.005, z + 0.008], 0.018, 0.018, { color: '#d3bf8e' }, 7); });
}

// ---- sunflowers. The old ones no longer turn with the sun: they all look east, to where it rises
export const SOWN: readonly V3[] = [[-0.21, 0, -0.18], [-0.02, 0, 0.1], [0.05, 0, -0.2], [0.2, 0, 0.17], [-0.22, 0, 0.21]];
export function sunflower(p: Plant): void {
  const { s, d, at, k } = p;
  const tall = [0.66, 0.54, 0.72, 0.5, 0.6][k];
  const way = d.between(-0.35, 0.35);
  const top = add(at, round(way, 0.035, tall));
  const up = stem(s, at, top, round(way + 0.4, -0.018), 0.0095, '#7d9f4a', 4);
  const [r, shade] = [d.between(0.046, 0.056), k % 2];
  const m = facing(add(top, round(way, 0.012)), [Math.sin(way), 0.22, Math.cos(way)], d.next());
  const rays = { long: r * 1.4, wide: r * 0.52, open: 1.35, curl: 1.5, tip: 'point', plain: true, colors: ['#f3a81c', '#fbc42c'], out: r * 0.82 } as const;
  s.frame(m, () => {
    s.ball([0, 0, 0], [r, 0.016, r], plant('#6a4526'), 11, 4);
    ring(s, 14, 0, rays);
  });
  s.level(2, () => {
    s.frame(m, () => ring(s, 14, 0.22, { ...rays, long: r * 1.25, open: 1.12, curl: 1.4, colors: [shade ? '#f7b524' : '#f9bd2b', '#ffd84f'] }));
    for (let i = 0; i < 7; i++) {
      const long = mix(0.17, 0.1, i / 6);
      const from = up(mix(0.14, 0.86, i / 6));
      const green = i % 2 ? '#6d9a45' : '#5c883c';
      leaf(s, from, way + 0.8 + i * GOLDEN, 0.35, long, long * 0.78, green, { tip: 'small', colors: ['#7da955', green] });
    }
  });
  close(p, m, () => { // seeds, in the spirals that they really lie in, paler towards the middle
    for (let i = 0; i < 130; i++) {
      const out = Math.sqrt((i + 0.5) / 130);
      const color = out < 0.35 ? '#a98a3c' : out < 0.7 ? '#5b3a20' : '#8a5a26';
      s.ball(round(i * GOLDEN, out * r * 0.9, 0.0155 * Math.sqrt(1 - (out * 0.9) ** 2)), [0.0032, 0.003, 0.0032], plant(color), 5, 3);
    }
  });
}

// ---- pumpkins, sitting among leaves like parasols
export function pumpkin(p: Plant): void {
  const { s, d, at, k } = p;
  const size = [0.098, 0.074, 0.084][k];
  const skin = ['#e8842a', '#d9602a', '#efa23c'][k];
  const RIBS = 9;
  const way = d.next() * TAU;
  const high = size * 0.74;
  s.ball(add(at, [0, high * 0.95, 0]), [size * 0.4, high * 0.88, size * 0.4], { color: skin }, 7, 5); // what the ribs close round
  for (let i = 0; i < RIBS; i++) {
    const a = way + (i / RIBS) * TAU;
    const rib = (): void => s.ball(add(at, round(a, size * 0.52, high * 0.95)), [size * 0.5, high, size * 0.5], { color: skin }, 7, 5);
    if (i % 3) s.level(2, rib);
    else rib();
  }
  s.level(2, () => {
    s.tube(add(at, [0, high * 1.6, 0]), add(at, round(way, size * 0.2, high * 2.15)), size * 0.13, size * 0.09, { color: '#8a8a4c' }, 6);
    const vine = [0.4, 1.7, 2.7, 3.9, 5.1].map((a) => add(at, round(way + a, size * d.between(1.35, 1.75))))
      .filter(([x, , z]) => Math.max(Math.abs(x), Math.abs(z)) < BED.half + 0.05);
    vine.forEach((foot, i) => {
      const top = add(foot, [d.between(-0.015, 0.015), d.between(0.09, 0.15), d.between(-0.015, 0.015)]);
      s.tube(add(foot, [0, -0.01, 0]), top, 0.0042, 0.0034, plant('#94ad5d'), 4, false);
      const m = facing(top, round(i * 2 + way, 0.35, 1));
      const wide = d.between(0.062, 0.08);
      const colors = ['#83aa50', i % 2 ? '#5d8b3c' : '#6b9a44'];
      const blade = { long: wide, wide: wide * 1.15, open: 1.35, curl: 1.75, cup: 0, tip: 'small', plain: true, colors } as const;
      s.frame(m, () => ring(s, 5, 0, blade));
      s.level(3, () => s.growFrom(foot, () => s.frame(m, () => ribs(s, 5, 0, blade, '#b5d186'))));
    });
    const [flower] = vine;
    if (!flower) return;
    const m = facing(add(flower, [0.03, 0.045, 0.03]), [0.3, 1, 0.2]);
    s.tube(flower, add(flower, [0.03, 0.047, 0.03]), 0.0032, 0.0032, plant('#94ad5d'), 4, false);
    s.frame(m, () => ring(s, 5, 0, { long: 0.052, wide: 0.036, open: 0.55, curl: 1.1, tip: 'point', plain: true, colors: ['#f2a51f', '#fcc63a'] }));
  });
}

