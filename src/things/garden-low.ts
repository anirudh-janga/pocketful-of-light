import type { Shaper } from '../core/shape.ts';
import { TAU } from '../lib/numbers.ts';
import { BED } from './garden.ts';
import { DEEP, GOLDEN, GREEN, add, close, facing, leaf, plant, ribs, ring, round, stem } from './petals.ts';
import type { Plant } from './petals.ts';
// What grows low in a garden, in rows: cabbages, lettuce with marigolds, and strawberries. Plump, and larger than life.
// ---- cabbage: a tight round head in a wide open rose of leaves; every third row is red
export function cabbage(p: Plant): void {
  const { s, d, at, k } = p;
  const red = Math.floor(k / 3) === 1;
  const [heart, inner, outer] = red ? ['#8d6b82', '#785a72', '#676d82'] : ['#c5d99a', '#a3c283', '#7fa67e'];
  const [size, way] = [d.between(0.88, 1.08), d.next() * TAU];
  s.ball(add(at, [0, 0.05 * size, 0]), [0.052 * size, 0.048 * size, 0.052 * size], plant(heart), 7, 4);
  const wide = { long: 0.125 * size, wide: 0.1 * size, open: 1.05, curl: 1.5, cup: 0.4, out: 0.012, tip: 'heart' } as const;
  const m = facing(at, [d.between(-0.1, 0.1), 1, d.between(-0.1, 0.1)], way);
  s.level(3, () => s.frame(m, () => {
    ring(s, 6, 0, { long: 0.092 * size, wide: 0.088 * size, open: 0.86, curl: 0.72, cup: 0.7, colors: [inner, inner, heart], out: 0.014 });
  }));
  s.level(2, () => s.frame(m, () => ring(s, 7, 0.4, { ...wide, colors: [inner, outer, outer] })));
  s.level(3, () => s.growFrom(at, () => s.frame(m, () =>
    ribs(s, 7, 0.4, { ...wide, colors: [] }, red ? '#a88aa0' : '#cfe0b8'))));
}

// ---- lettuce in green and red, between two rows of marigolds that keep the snails away
export function salad(p: Plant): void {
  const { s, d, at, k } = p;
  const row = k % 5; // rows run along z
  if (row === 0 || row === 4) return marigold(p);
  const [dark, light] = row === 2 ? ['#8a4a4c', '#b06a5c'] : ['#86b54a', '#bcd873'];
  const [size, way] = [d.between(0.85, 1.12), d.next() * TAU];
  s.ball(add(at, [0, 0.022, 0]), [0.034 * size, 0.03 * size, 0.034 * size], plant(light), 6, 3);
  s.frame(facing(at, [0, 1, 0], way), () => {
    for (const [level, many, open, long, from] of [[3, 4, 0.5, 0.058, 0], [2, 6, 1.0, 0.07, 0.5]] as const) {
      const blade = { long: long * size, wide: long * size * 0.95, open, curl: open + 0.45, cup: 0.6, tip: 'heart', out: 0.006 } as const;
      s.level(level, () => ring(s, many, from, { ...blade, colors: [light, light, dark] }));
    }
  });
}
function marigold(p: Plant): void {
  const { s, d, at } = p;
  const way = d.next() * TAU;
  s.level(3, () => {
    for (let i = 0; i < 5; i++) {
      leaf(s, at, way + i * GOLDEN, d.between(0.5, 1.1), d.between(0.045, 0.065), 0.02, i % 2 ? GREEN : DEEP, { tip: 'small', plain: true });
    }
  });
  for (let i = 0; i < 2; i++) {
    const a = way + i * 2.6;
    const head = add(at, round(a, 0.022 + i * 0.012, d.between(0.075, 0.105)));
    stem(s, at, head, round(a + 2, 0.004), 0.0035, GREEN, 2);
    const colors = i ? ['#f09a1f', '#ffc23d'] : ['#ee7d1a', '#fba02c'];
    const m = facing(head, round(a, 0.35, 1), d.next());
    s.ball(head, [0.021, 0.009, 0.021], plant(colors[0]), 7, 3);
    s.level(2, () => s.frame(m, () => ring(s, 9, 0, { long: 0.031, wide: 0.0155, open: 1.25, curl: 1.45, tip: 'small', plain: true, colors })));
    close(p, m, () => {
      ring(s, 7, 0.3, { long: 0.021, wide: 0.012, open: 0.8, curl: 1.1, tip: 'small', plain: true, colors: [...colors].reverse() });
      s.ball([0, 0.009, 0], [0.008, 0.005, 0.008], plant('#a5521a'), 6, 3);
    });
  }
}

// ---- strawberries on straw, which keeps them clean
export function strawberry(p: Plant): void {
  const { s, d, at } = p;
  const way = d.next() * TAU;
  for (let i = 0; i < 7; i++) {
    const a = way + i * GOLDEN;
    const to = add(at, round(a, d.between(0.03, 0.062), d.between(0.045, 0.075)));
    const three = (): void => {
      s.tube(at, to, 0.0022, 0.0018, plant('#8aa85a'), 3, false);
      s.frame(facing(to, round(a, 0.5, 1)), () =>
      ring(s, 3, a, { long: 0.04, wide: 0.034, open: 1.2, curl: 1.45, tip: 'small', plain: true, colors: [i % 2 ? '#5f9742' : '#4f8638'] }));
    };
    if (i % 3) s.level(i % 3 === 1 ? 2 : 3, three);
    else three();
  }
  s.level(2, () => {
    for (let i = 0; i < 4; i++) {
      const a = way + 1 + i * 1.7;
      const bow = add(at, round(a, 0.05, 0.05));
      const end = add(at, round(a, d.between(0.078, 0.092), 0.024));
      s.tube(at, bow, 0.0018, 0.0016, plant('#a9be74'), 3, false);
      s.tube(bow, end, 0.0016, 0.0014, plant('#a9be74'), 3, false);
      if (i === 3) { // one still in flower
        s.frame(facing(bow, round(a, 0.4, 1)), () => {
          ring(s, 5, 0, { long: 0.018, wide: 0.0165, open: 1.25, tip: 'round', plain: true, colors: ['#fffdf4'] });
          s.ball([0, 0.003, 0], [0.006, 0.004, 0.006], plant('#f2c53a'), 6, 3);
        });
        continue;
      }
      const m = facing(end, round(a, 0.2, -1));
      s.frame(m, () => {
        const ripe = plant(i === 2 ? '#e8745a' : '#d92f2f');
        s.ball([0, 0.009, 0], [0.0145, 0.0135, 0.0145], ripe, 7, 4);
        s.tube([0, 0.012, 0], [0, 0.031, 0], 0.0128, 0, ripe, 7, false);
      });
      close(p, m, () => {
        ring(s, 5, 0.2, { long: 0.015, wide: 0.007, open: 1.35, tip: 'point', plain: true, colors: ['#6da03f'], out: 0.002 });
        for (let q = 0; q < 14; q++) {
          s.ball(round(q * GOLDEN, 0.0131 * Math.sqrt(1 - (q / 16) ** 2), 0.009 + q * 0.0009), [0.0018, 0.002, 0.0018], plant('#f6d873'), 4, 3);
        }
      });
    }
  });
}
export function straw(s: Shaper): void {
  const ROOM = BED.half - 0.03;
  const d = s.dice('straw');
  s.level(3, () => {
    for (let k = 0; k < 110; k++) {
      const [x, z, a] = [d.between(-ROOM, ROOM) * 0.95, d.between(-ROOM, ROOM) * 0.95, d.next() * TAU];
      const way = round(a, d.between(0.025, 0.045));
      const y = d.between(0.002, 0.012);
      s.tube([x - way[0], 0.001, z - way[2]], [x + way[0], y, z + way[2]], 0.0024, 0.0024, { color: d.pick(['#dcc27c', '#e8d397', '#cdb068']) }, 3, false);
    }
  });
}

