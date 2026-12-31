import type { Level, Shape } from '../core/shape.ts';
import { shaped } from '../core/thing.ts';
import type { Parts } from '../core/thing.ts';
import { things } from '../things/index.ts';
// Makes shapes on a thread of its own, so the picture never waits for one.
export interface Order { key: string; thing: string; look: number; seed: number; level: Level }
export interface Made { key: string; level: Level; parts: Parts }

const registry = things();
const lists = (s: Shape): ArrayBufferLike[] =>
  [s.solid, s.leaves].flatMap((p) => (p ? Object.values(p).filter((v) => v instanceof Float32Array).map((v) => v.buffer) : []));

async function make(order: Order): Promise<void> {
  const parts = await shaped(registry.get(order.thing), order.look, order.seed, order.level);
  const made: Made = { key: order.key, level: order.level, parts };
  (self as unknown as Worker).postMessage(made, Object.values(parts).flatMap(lists) as Transferable[]);
}
// a promise that fails says nothing to the page, and the store has to hear that this maker is free again
self.onmessage = ({ data }: MessageEvent<Order>) => void make(data).catch(reportError);
