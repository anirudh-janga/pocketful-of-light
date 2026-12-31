import type { Carving } from '../src/core/carved.ts';
import { LEVELS } from '../src/core/shape.ts';
import type { Level, Shape } from '../src/core/shape.ts';
import { CALM, METRES } from '../src/core/thing.ts';
import type { Thing } from '../src/core/thing.ts';
import { STILL, apply } from '../src/lib/matrix.ts';
import { KIND } from '../src/style/paint.ts';
import { things } from '../src/things/index.ts';
import { between, must } from './say.ts';
import { FLOWERS, STANDARDS } from './standards.ts';
// Every shape, without a browser: the same each time, true to size, not too heavy, and
// finer detail only ever adds to it.
const HEAVY = [6000, 40000, 260000, 700000] as const; // corners at each level, for all its parts

type Lists = Record<string, Float32Array>;
const lists = (s: object | null): Lists =>
  Object.fromEntries(Object.entries(s ?? {}).filter(([, l]) => l instanceof Float32Array)) as Lists;

/** Is the rougher shape still there, word for word, at the start of the finer one? */
export function holds(fine: Shape, rough: Shape, level: Level): boolean {
  return (['solid', 'leaves'] as const).every((kind) => {
    const [f, r] = [fine[kind], rough[kind]];
    if (!r) return !f?.upTo[level - 1];
    if (!f || f.upTo[level - 1] !== r.upTo[level - 1]) return false;
    const [a, b] = [lists(f), lists(r)];
    return Object.keys(b).every((k) => {
      const each = b[k].length / r.upTo[3];
      const end = each * r.upTo[level - 1];
      for (let i = 0; i < end; i++) if (a[k][i] !== b[k][i]) return false;
      return true;
    });
  });
}

/** Leaves are filled out from behind by something soft. A flat side of it, square to the axes, is a green box. */
function blocky({ solid }: Shape): boolean {
  if (!solid) return false;
  const flat = (k: number, axis: number): boolean => [0, 1, 2].every((c) => Math.abs(solid.normal[(k + c) * 3 + axis]) > 0.9999);
  for (let k = 0; k < solid.upTo[3]; k += 3) {
    if (solid.kind[k] === KIND.leafy && [0, 1, 2].some((axis) => flat(k, axis))) return true;
  }
  return false;
}

/** How far a flower reaches under the spot it grows from, leaving out bare stone. A mound of plain green once stood under some. */
function mound({ solid }: Shape): number {
  let low = 0;
  for (let k = 0; k < (solid?.upTo[3] ?? 0); k++) if (solid!.kind[k] !== KIND.rock) low = Math.min(low, solid!.position[k * 3 + 1]);
  return -low;
}

function measure(thing: Thing, look: number, carving?: Carving): readonly [number, number, number] {
  const parts = thing.recipe(look, 7, 2, carving);
  const state = thing.start?.(7, STILL, 0);
  const senses = { ...CALM, lake: () => -9 };
  const pose = thing.pose?.(state, senses);
  const size = Math.hypot(...(thing.where?.(state, senses) ?? STILL).slice(0, 3)); // a lamb is drawn as a sheep, and made small
  const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (const [name, shape] of Object.entries(parts)) {
    for (const m of pose ? (pose[name] ?? []) : [STILL]) {
      for (const list of [shape.solid?.position, shape.leaves?.position]) {
        for (let i = 0; i < (list?.length ?? 0); i += 3) {
          apply(m, [list![i], list![i + 1], list![i + 2]]).forEach((v, k) => {
            low[k] = Math.min(low[k], v);
            high[k] = Math.max(high[k], v);
          });
        }
      }
    }
  }
  return [0, 1, 2].map((k) => (high[k] - low[k]) * METRES * size) as unknown as readonly [number, number, number];
}

for (const thing of things().all()) {
  const carving = await thing.carving?.();
  for (let look = 0; look < (thing.looks?.length ?? 1); look++) {
    const who = `${thing.id}/${look}`;
    const all = LEVELS.map((l) => thing.recipe(look, 7, l, carving));
    const again = thing.recipe(look, 7, 4, carving);
    for (const [name, shape] of Object.entries(all[3])) {
      must(`${who} ${name} is the same every time`, holds(again[name], shape, 4));
      for (const l of [1, 2, 3] as const) {
        const rough = all[l - 1][name];
        must(`${who} ${name}: finer detail leaves level ${l} alone`, !!rough && holds(shape, rough, l));
      }
      const ok = [shape.solid, shape.leaves].every((s) => Object.values(lists(s)).every((l) => l.every(Number.isFinite)));
      must(`${who} ${name} is made of real numbers`, ok);
    }
    for (let seed = 1; seed <= (thing.variants ?? 1); seed++) {
      const block = Object.values(thing.recipe(look, seed, 4, carving)).some(blocky);
      must(`${who}, number ${seed}: what fills its greenery is round, and never a plain block`, !block);
    }
    for (const l of LEVELS) {
      const corners = Object.values(all[3]).reduce((n, s) => n + (s.solid?.upTo[l - 1] ?? 0) + (s.leaves?.upTo[l - 1] ?? 0), 0);
      must(`${who} is light enough at level ${l}`, corners <= HEAVY[l - 1], `${corners} corners`);
    }
    if (FLOWERS[thing.id]) must(`${who} grows from the ground or a stone, not from a mound`, Object.values(all[3]).every((s) => mound(s) < 0.07));
    const [across, tall, deep] = measure(thing, look, carving);
    const { long, wide, high } = thing.size;
    // animals are told to the shoulder, and hold their heads above it
    if (high) between(`${who}: metres high`, tall / high, 0.75, thing.step ? 1.9 : 1.45);
    if (long) between(`${who}: metres long`, Math.max(across, deep) / long, 0.6, 1.45);
    if (long && wide) between(`${who}: metres wide`, Math.min(across, deep) / Math.min(wide, long), 0.6, 1.45);
  }
  const s = STANDARDS[thing.id];
  for (const way of ['long', 'wide', 'high'] as const) {
    const [ours, real] = [thing.size[way], s?.[way]];
    if (ours !== undefined && real) between(`${thing.id} is as ${way} as a real one`, ours, ...real);
  }
}
