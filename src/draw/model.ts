import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { METRES } from '../core/thing.ts';
import type { Pose, Thing } from '../core/thing.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { asMade } from '../style/index.ts';
// A TEST: things whose shape comes from a file made in Blender. Every named part of the
// file is put where the thing's pose says.
const FILES: Record<string, string> = { princess: new URL('../../models/princess.glb', import.meta.url).href };

/** In the file x is forward and one is a metre. In the game z is forward. */
const AXES = new THREE.Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, METRES).multiplyScalar(1 / METRES);

export class Model {
  readonly group = new THREE.Group();
  readonly ready: Promise<void>;
  corners = 0;
  private readonly named = new Map<string, THREE.Object3D>();
  private readonly halves = new Map<string, THREE.Group>();

  constructor(thing: Thing) {
    this.group.visible = false;
    this.ready = this.load(thing).catch((e: unknown) => console.error('A model could not be read', e));
  }

  private async load(thing: Thing): Promise<void> {
    const { file, apart } = thing.model!;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const { scene } = await loader.loadAsync(FILES[file]);
    scene.updateMatrixWorld(true);
    for (const name of ['body', ...Object.keys(apart)]) {
      const g = new THREE.Group();
      g.matrixAutoUpdate = false;
      this.halves.set(name, g);
      this.group.add(g);
    }
    const top = scene.getObjectByName('locomotive') ?? scene;
    scene.traverse((o) => {
      if (o.name) this.named.set(o.name, o);
      if (!(o instanceof THREE.Mesh)) return;
      this.corners += o.geometry.index?.count ?? 0;
      asMade(o);
    });
    for (const o of [...top.children]) {
      const half = Object.keys(apart).find((h) => apart[h].some((n) => o.name.startsWith(n))) ?? 'body';
      this.halves.get(half)!.add(o);
    }
  }

  place(at: Mat4, pose: Pose | null): void {
    this.group.visible = true;
    this.group.matrixAutoUpdate = false;
    this.group.matrix.fromArray(at as number[]);
    this.group.matrixWorldNeedsUpdate = true;
    for (const [name, [m]] of Object.entries(pose ?? {})) {
      const half = this.halves.get(name);
      const o = half ?? this.named.get(name);
      if (!o) continue;
      o.matrixAutoUpdate = false;
      o.matrix.fromArray(m as number[]);
      if (half) o.matrix.multiply(AXES);
      o.matrixWorldNeedsUpdate = true;
    }
  }
}
