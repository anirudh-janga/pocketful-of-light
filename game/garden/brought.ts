import type { Flower } from './flowers.ts';
import { OTHERS, REGIONS, flowerOf } from './flowers.ts';
import { asFlower, builtOf } from './built.ts';
import { diggable, dugOf } from './dig.ts';
import type { Spot } from './geo.ts';
import { mixture } from './mixes.ts';
import type { Change, Planting } from './planting.ts';
// A garden that was planted in Sunday Garden. That game kept it in this same browser, as the strokes of the finger that made it,
// so it can be drawn again here, stroke by stroke.
export const earlier = (): string | null => {
  try {
    return localStorage.getItem('garden-save');
  } catch {
    return null;
  }
};

interface Stroke {
  with: Flower;
  color: number;
  along: Spot[];
}
const SIZE = 0.85; // its clearing was a little wider than this garden is deep
const STEP = 0.45;
const SETS: Record<string, string> = { lantern: 'lamp', rocks: 'rock' };
const WHOLE = { spring: 1, summer: 1, autumn: 1 };

/** Which flower, and in which color: "rose-tea", "rose-tea:3", or a mixture. What followed once about beds is left out. */
function chosen(words: string): { with: Flower; color: number } | null {
  const [id, color] = words.split(/[@#]/)[0].split(':');
  if (id.startsWith('mix') || id === 'water-mix') {
    const where = id.includes('water') ? OTHERS.find((c) => c.id === 'water') : REGIONS.find((c) => `mix-${c.id}` === id);
    return { with: mixture(where ?? OTHERS.find((c) => c.id in WHOLE)!), color: -1 };
  }
  const flower = flowerOf(id);
  return flower ? { with: flower, color: color && Number(color) < flower.colors.length ? Number(color) : -1 } : null;
}

/** From centimeters, each after the one before, to where it lies in this garden. */
function spots(text: string): Spot[] {
  const n = text.split(',').map(Number);
  const out: Spot[] = [];
  let [x, z] = [0, 0];
  for (let i = 0; i + 1 < n.length; i += 2) {
    x += n[i];
    z += n[i + 1];
    if (Number.isFinite(x + z)) out.push([(x / 100) * SIZE, (-z / 100) * SIZE]);
  }
  return out;
}
/** Spots evenly along a stroke. */
function evenly(all: Spot[], step: number): Spot[] {
  const out = all.slice(0, 1);
  for (const to of all.slice(1)) {
    for (;;) {
      const from = out.at(-1)!;
      const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (far < step) break;
      out.push([from[0] + ((to[0] - from[0]) * step) / far, from[1] + ((to[1] - from[1]) * step) / far]);
    }
  }
  return out;
}

/** What was drawn there, without what was rubbed out later. Nothing if it cannot be read. */
export function strokesOf(text: string | null): Stroke[] {
  let rows: unknown;
  try {
    const kept = JSON.parse(text ?? '') as { v?: number; a?: unknown } | null;
    rows = kept?.v === 1 ? kept.a : null;
  } catch {
    return [];
  }
  let all: Stroke[] = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!Array.isArray(row) || row.length < 2) continue;
    const [kind, what] = row.map(String);
    const along = spots(String(row.at(-1)));
    if (!along.length) continue;
    if (kind === 'e') {
      const r = (Number(what) / 100) * SIZE;
      const gone = ([x, y]: Spot): boolean => along.some((p) => Math.hypot(p[0] - x, p[1] - y) < r);
      all = all.flatMap((s) => parted(s, gone));
      continue;
    }
    const id =
      kind === 'o'
        ? 'pond'
        : kind === 'p'
          ? 'path'
          : kind === 'b'
            ? 'bridge'
            : kind === 'r'
              ? 'rock'
              : (SETS[what] ?? what.replace('Edge', '_edge'));
    const dug = dugOf(id);
    const built = builtOf(id);
    const made = kind === 'f' ? chosen(what) : dug ? { with: diggable(dug), color: 1 } : built ? { with: asFlower(built), color: 0 } : null;
    if (made) all.push({ ...made, along: kind === 'b' ? [along[Math.floor(along.length / 2)]] : evenly(along, STEP) });
  }
  return all;
}
/** A stroke is in pieces where something was rubbed out of it. */
function parted(s: Stroke, gone: (at: Spot) => boolean): Stroke[] {
  const out: Spot[][] = [[]];
  for (const at of s.along) {
    if (!gone(at)) out.at(-1)!.push(at);
    else if (out.at(-1)!.length) out.push([]);
  }
  return out.filter((along) => along.length).map((along) => ({ ...s, along }));
}

/** Draws it all again, as one thing that can be taken back. First the ground, then what stands on it, then the flowers. */
export function plantAgain(strokes: readonly Stroke[], planting: Planting): Change {
  const order = (s: Stroke): number => (s.with.dug ? (s.with.id === 'pond' ? 0 : 1) : s.with.built ? 2 : 3);
  const [put, took] = [new Set<Change['put'][number]>(), new Set<Change['took'][number]>()];
  planting.begin();
  for (const s of [...strokes].sort((a, b) => order(a) - order(b))) {
    planting.lift();
    const way = order(s) < 3 ? 'one' : 'clump';
    const line = s.along.length > 1 && (!!s.with.built?.long || !!s.with.dug);
    for (const at of s.with.built && !s.with.built.long && s.with.id !== 'rock' ? s.along.slice(-1) : s.along) {
      if (s.with.id === 'rock') planting.lift();
      const c = planting.touch(at, { flower: s.with, color: s.color, way }, line);
      for (const p of c.put) put.add(p);
      for (const p of c.took) if (!put.delete(p)) took.add(p);
    }
  }
  planting.done();
  return { put: [...put], took: [...took] };
}
