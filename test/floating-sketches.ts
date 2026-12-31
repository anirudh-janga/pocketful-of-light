import { Matrix4, NormalBlending, Vector3 } from 'three';
import type { InstancedMesh, Material, Mesh, Object3D } from 'three';
import { ENTRIES } from '../src/catalogue/entries.ts';
import type { Mat4 } from '../src/lib/matrix.ts';
import { must } from './say.ts';
import type { Card } from './touching.ts';
import { Heap, told } from './touching.ts';
// Nothing floats in the sketches either: those things that wait in the catalogue to be drawn in detail.
// They are made of meshes, not of shapes, so what is solid is gathered from those.


/** A page that is not there: sketches paint letters and leaves on small canvases, which matter to no one here. */
const nothing = (): unknown => new Proxy(() => 0, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'data' ? new Uint8ClampedArray(4 * 1024 * 1024) : nothing()),
  apply: () => nothing(),
  set: () => true,
});
Object.assign(globalThis, { document: { createElement: () => ({ width: 1, height: 1, style: {}, getContext: nothing, addEventListener() {} }) } });
const { warn, error } = console;
console.warn = console.error = () => {}; // three cannot save those canvases, and says so for each

const isMesh = (o: Object3D): o is Mesh => 'isMesh' in o;
const instanced = (o: Object3D): o is InstancedMesh => 'isInstancedMesh' in o;
/** Smoke, light and what the graphics card bends into shape are not solid. */
function solid(o: Mesh): boolean {
  for (let p: Object3D | null = o; p; p = p.parent) if (p.userData.air || !p.visible) return false;
  return !('isInstancedBufferGeometry' in o.geometry) && (o.material as Material).blending === NormalBlending
    && (o.material as Material).type !== 'ShaderMaterial';
}
/** Where each leaf of a tree is, and how far it reaches. Every six corners are one leaf. */
function leavesOf({ attributes: { position, aK } }: Mesh['geometry'], m: Matrix4): Card[] {
  const out: Card[] = [];
  const tall = m.getMaxScaleOnAxis();
  for (let n = 0; n < aK.count; n++) {
    const wide = Math.hypot(aK.getX(n), aK.getY(n)) * Math.SQRT1_2;
    if (!wide) continue;
    const [x, y, z] = new Vector3().fromBufferAttribute(position, n).applyMatrix4(m);
    out.push({ at: [x, y, z], size: wide * tall });
    n += 5;
  }
  return out;
}
function heapOf(object: Object3D): Heap {
  const heap = new Heap();
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (!isMesh(o) || !solid(o)) return;
    const { attributes, index } = o.geometry;
    const { aK } = attributes; // a tree's leaves are points here, and the graphics card makes cards of them
    const wood = aK && Array.from({ length: aK.count }, (_, n) => n).filter((n) => !aK.getX(n) && !aK.getY(n));
    for (let k = 0; k < (instanced(o) ? o.count : 1); k++) {
      const m = o.matrixWorld.clone();
      if (instanced(o)) {
        const own = new Matrix4();
        o.getMatrixAt(k, own);
        m.multiply(own);
      }
      heap.add(attributes.position.array, m.elements as unknown as Mat4, attributes.position.count * 3, wood ?? index?.array);
      if (aK) heap.cards.push(...leavesOf(o.geometry, m));
    }
  });
  return heap;
}

for (const entry of ENTRIES) {
  if (entry.stands !== 'sketch') continue;
  const found: string[] = [];
  for (let look = 0; look < (entry.looks?.length || 1); look++) {
    const made = entry.make(look);
    made.update?.(0, 0);
    const list = heapOf(made.object).loose(entry.ground === false ? null : 0);
    if (list.length) found.push(`look ${look}: ${told(list)}`);
  }
  must(`nothing floats in ${entry.id}`, !found.length, found.join(' | '));
}
Object.assign(console, { warn, error });
