import type { Level, Shape } from '../core/shape.ts';
import type { Parts } from '../core/thing.ts';
import { things } from '../things/index.ts';
// Makes shapes on a thread of its own, so the picture never waits for one.
export interface Order { key: string; thing: string; look: number; seed: number; level: Level }
export interface Made { key: string; level: Level; parts: Parts }

const registry = things();
const lists = (s: Shape): ArrayBufferLike[] =>
  [s.solid, s.leaves].flatMap((p) => (p ? Object.values(p).filter((v) => v instanceof Float32Array).map((v) => v.buffer) : []));

self.onmessage = ({ data }: MessageEvent<Order>) => {
  const parts = registry.get(data.thing).recipe(data.look, data.seed, data.level);
  const made: Made = { key: data.key, level: data.level, parts };
  (self as unknown as Worker).postMessage(made, Object.values(parts).flatMap(lists) as Transferable[]);
};
