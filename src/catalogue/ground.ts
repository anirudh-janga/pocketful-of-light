import * as THREE from 'three';
import { hills } from '../lib/numbers.ts';
import { dressed } from '../style/index.ts';
// Ground to try things on, before they are let into the world: what walks well on a flat floor
// may slide or sink on a slope. A round piece of it goes along under whoever walks.
type Height = (x: number, z: number) => number;
/** Heights in units. The slope is as steep as the steepest meadow; the shore goes down into still water at 0, just past
 * where an animal that is asked to walk goes round. */
const HEIGHTS: Record<string, Height> = {
  slope: (x) => x * 0.3,
  uneven: (x, z) => hills(x * 0.8 + 9, z * 0.8 + 4, 2) * 0.4,
  shore: (x) => x * 0.16 + 0.58,
};
export const GROUNDS = [['', 'Flat'], ['slope', 'Slope'], ['uneven', 'Uneven'], ['shore', 'Shore']] as const;
export const heightOf = (id: string): Height => HEIGHTS[id] ?? (() => 0);
export const dryOn = (id: string, x: number, z: number): boolean => id !== 'shore' || heightOf(id)(x, z) > 0;

const [AROUND, RINGS, NEAR] = [48, 20, 0.01];
export class Patch {
  readonly group = new THREE.Group();
  private readonly turf: THREE.Mesh;
  private readonly water: THREE.Mesh;
  private readonly spots: readonly (readonly [number, number])[];

  constructor(radius: number) {
    const disc = new THREE.RingGeometry(0.0001, radius, AROUND, RINGS).rotateX(-Math.PI / 2);
    const { position } = disc.attributes;
    this.spots = Array.from({ length: position.count }, (_, k) => [position.getX(k), position.getZ(k)]);
    this.turf = dressed(disc, { color: '#8fa860', kind: 'rock' });
    this.water = dressed(new THREE.CircleGeometry(radius, AROUND).rotateX(-Math.PI / 2), { color: '#5aa5c4' }, false);
    for (const m of [this.turf, this.water]) {
      m.castShadow = m.frustumCulled = false;
      this.group.add(m);
    }
  }

  /** Lays it round this spot, which stays in the middle of the stage. */
  lay(id: string, x: number, z: number): void {
    this.group.visible = id !== '';
    if (!this.group.visible) return;
    const height = heightOf(id);
    const { position, normal } = this.turf.geometry.attributes;
    const up = new THREE.Vector3();
    this.spots.forEach(([a, b], k) => {
      const [px, pz] = [x + a, z + b];
      const y = height(px, pz);
      up.set(y - height(px + NEAR, pz), NEAR, y - height(px, pz + NEAR)).normalize();
      position.setXYZ(k, px, y, pz);
      normal.setXYZ(k, up.x, up.y, up.z);
    });
    position.needsUpdate = normal.needsUpdate = true;
    this.turf.position.set(-x, -height(x, z), -z); // its marks belong to the ground, so they pass by
    this.water.visible = id === 'shore';
    this.water.position.y = -height(x, z);
  }

  forget(): void {
    for (const m of [this.turf, this.water]) m.geometry.dispose();
  }
}
