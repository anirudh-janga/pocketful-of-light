import { Matrix4, NormalBlending } from 'three';
import type { InstancedMesh, Material, Mesh, Object3D } from 'three';
import { ENTRIES } from '../src/catalogue/entries.ts';
import type { Mat4 } from '../src/lib/matrix.ts';
import { must } from './say.ts';
import { Heap, told } from './touching.ts';
// Nothing floats in the sketches either: those things that wait in the catalogue to be drawn in detail.
// They are made of meshes, not of shapes, so what is solid is gathered from those.

/** Still to be mended, one to a line. A name comes off this list with its mend, and no new one goes on. */
const WAITING: readonly string[] = [
  'animal-beaver',
  'animal-deer',
  'animal-dolphin',
  'animal-hedgehog',
  'animal-hen',
  'animal-puffin',
  'animal-reindeer',
  'animal-seal',
  'animal-squirrel',
  'beehives',
  'boat-fisher',
  'boat-row',
  'boat-sail',
  'boat-steamer',
  'home-coppermill-coppersmith',
  'home-coppermill-cottage',
  'home-coppermill-mill_house',
  'home-coppermill-sawmill',
  'home-coppermill-wheelhouse',
  'home-coppermill-works',
  'home-edelbrook-barn',
  'home-edelbrook-chalet',
  'home-edelbrook-cottage',
  'home-edelbrook-farm',
  'home-edelbrook-hut',
  'home-edelbrook-mill',
  'home-edelbrook-station',
  'home-edelbrook-timber',
  'home-lavender-borie',
  'home-lavender-mas',
  'home-lavender-shop',
  'home-lavender-station',
  'home-lavender-stillhouse',
  'home-lavender-village',
  'home-marigold-arcade',
  'home-marigold-boathouse',
  'home-marigold-customs',
  'home-marigold-lighthouse',
  'home-marigold-tall',
  'home-saltwhistle-bandstand',
  'home-saltwhistle-beachhuts',
  'home-saltwhistle-netshed',
  'home-saltwhistle-parlour',
  'home-saltwhistle-stilt',
  'home-saltwhistle-upturned',
  'home-snowbell-bakery',
  'home-snowbell-cabin',
  'home-snowbell-lodge',
  'home-snowbell-sledbarn',
  'home-snowbell-station',
  'home-windmere-bell',
  'home-windmere-farm',
  'home-windmere-glasshouse',
  'home-windmere-station',
  'home-windmere-steps',
  'home-windmere-windmill',
  'jetty',
  'landmark-coppermill-station',
  'landmark-edelbrook-chapel',
  'landmark-edelbrook-teahouse',
  'landmark-lavender-chapel',
  'landmark-lavender-dovecote',
  'landmark-marigold-church',
  'landmark-marigold-market',
  'landmark-marigold-station',
  'landmark-saltwhistle-station',
  'landmark-snowbell-icecave',
  'landmark-snowbell-stave',
  'landmark-windmere-weighhouse',
  'lilies',
  'piece-coppermill-dam',
  'piece-coppermill-greatwheel',
  'piece-edelbrook-watermill',
  'piece-marigold-light',
  'piece-marigold-quay',
  'piece-windmere-canalside',
  'piece-windmere-drawbridge',
  'piece-windmere-houseboat',
  'piece-windmere-turning',
  'tree-apple',
  'tree-bamboo',
  'tree-beech',
  'tree-cherry',
  'tree-cypress',
  'tree-hazel',
  'tree-oak',
  'tree-palm',
  'tree-pine',
  'tree-poplar',
  'tree-rowan',
  'tree-tea',
  'tree-willow',
  'washing',
  'well',
  'woodpile',
];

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
function heapOf(object: Object3D): Heap {
  const heap = new Heap();
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (!isMesh(o) || !solid(o)) return;
    const { attributes, index } = o.geometry;
    for (let k = 0; k < (instanced(o) ? o.count : 1); k++) {
      const m = o.matrixWorld.clone();
      if (instanced(o)) {
        const own = new Matrix4();
        o.getMatrixAt(k, own);
        m.multiply(own);
      }
      heap.add(attributes.position.array, m.elements as unknown as Mat4, attributes.position.count * 3, index?.array);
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
    if (list.length && WAITING.includes(entry.id)) break;
  }
  if (WAITING.includes(entry.id)) must(`${entry.id} no longer floats, so it can come off the list in test/floating-sketches.ts`, found.length > 0);
  else must(`nothing floats in ${entry.id}`, !found.length, found.join(' | '));
}
Object.assign(console, { warn, error });
