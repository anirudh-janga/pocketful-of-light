import { makeReaders, open_, part } from '../camera/readers.js';
import type { Model } from '../camera/readers.js';
import type { Lists } from './pieces.ts';
// The wood round the meadow. It hides where our land ends and the painted mountains begin.
const INNER = 30, OUTER = 50, MANY = 460, KINDS = ['pA', 'pB', 'pA', 'oak', 'birch'];
const wild = (n: number): number => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

/** Where each tree stands, kind by kind: x, y, z and size. Always the same wood. */
export function planted(): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (let k = 0; k < MANY; k++) {
    const a = wild(k + .1) * Math.PI * 2, far = INNER + (OUTER - INNER) * wild(k + .37) ** .8, kind = KINDS[Math.floor(wild(k + .71) * KINDS.length)];
    if (!out.has(kind)) out.set(kind, []);
    out.get(kind)!.push(Math.cos(a) * far, Math.sin(a) * far, 0, .95 + wild(k + .53) * .8);
  }
  return out;
}

export interface Stand { model: Model; kind: string; places: Float32Array }
export async function makeWood(gl: WebGL2RenderingContext, flora: Lists['solid']['flora']): Promise<Stand[]> {
  const read = makeReaders(gl);
  return Promise.all([...planted()].map(async ([kind, places]) => {
    const [file, corners, ends] = flora[kind][2];
    const model = read.floraOf(await open_(await part(file, 'solid/')), corners, ends)[0];
    return { model, kind, places: new Float32Array(places) };
  }));
}
