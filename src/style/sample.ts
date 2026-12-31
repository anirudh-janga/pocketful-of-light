import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU, hills, smooth } from '../lib/numbers.ts';
import { GRASS } from './palette.ts';
import { KIND } from './paint.ts';
import type { Kind, Leaf } from './paint.ts';
import { Meadow, Painter, Sky, dressed, foliage, fieldPictures, groundMaterial, lakeMaterial, light, plainRenderer, setSeason } from './index.ts';
import type { Card, Field, FieldCover } from './index.ts';
// A small scene that uses nothing but the style: plain shapes from Three.js, a field and a
// pond. It shows how to use the style, proves that it stands alone, and is what
// check/style.cjs compares with the pictures we have agreed on. Change it as little as you can.
const [COUNT, CELL, WIDE] = [81, 0.5, 40];
const START = -WIDE / 2;
const POND = [7, 5, 4.5] as const;
const EDGES = 320;
const lane = (x: number, z: number): number => Math.abs(x + 1.5 + Math.sin(z * 0.4));

const at = (x: number, z: number): number => {
  const shore = Math.hypot(x - POND[0], z - POND[1]) - POND[2];
  return 0.35 + hills(x / 9 + 4, z / 9, 2) * smooth(3, 14, -z) * 2.4 - 1.9 * smooth(1, -3, shore);
};

function field(): { field: Field; cover: FieldCover; ground: THREE.BufferGeometry } {
  const height = new Float32Array(COUNT * COUNT);
  const cover = {
    grass: new Uint8Array(COUNT * COUNT * 4), map: new Uint8Array(COUNT * COUNT * 4), edge: new Uint8Array(EDGES * EDGES * 2),
  };
  const g = new THREE.PlaneGeometry(WIDE, WIDE, COUNT - 1, COUNT - 1).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const color = new Float32Array(COUNT * COUNT * 3);
  for (let k = 0; k < COUNT * COUNT; k++) {
    const [x, z] = [p.getX(k), p.getZ(k)];
    height[k] = at(x, z);
    p.setY(k, height[k]);
    const c = GRASS[hills(x / 5, z / 5, 2) > 0.5 ? 1 : 0];
    color.set(c, k * 3);
    cover.grass.set([...c.map((v) => v ** (1 / 2.2) * 255), 255], k * 4);
    cover.map.set([Math.min(255, lane(x, z) * 32), 255, 255, height[k] > 0.12 ? 255 : 0], k * 4);
  }
  for (let k = 0; k < EDGES * EDGES; k++) {
    const [x, z] = [k % EDGES, Math.floor(k / EDGES)].map((v) => START + (v + 0.5) * (WIDE / EDGES));
    cover.edge.set([Math.min(1, lane(x, z) / 3) * 255, 255], k * 2);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.computeVertexNormals();
  return { field: { count: COUNT, cell: CELL, start: START, wide: WIDE, height, at }, cover, ground: g };
}

const COLOUR: Record<Exclude<Kind, 'leafy' | 'pied' | 'flower' | 'flame'>, string> = {
  plain: '#c8553d', stone: '#b5aa9a', boards: '#93704e', plaster: '#efe4cf', shingle: '#8a5a44', glass: '#7fa6b8', metal: '#3b5b4c',
  lamp: '#ffd89a', fur: '#c77a43', stem: '#5f8f3e', rock: '#8f8a86',
};
const BUSHES: readonly (readonly [Leaf, string])[] = [['round', '#5d9440'], ['needle', '#3c7a5a'], ['strand', '#8fb356'], ['blossom', '#f3c6cf']];
function bush(x: number, z: number, seed: number): Card[] {
  const d = dice(seed);
  return Array.from({ length: 70 }, () => {
    const [a, up] = [d.next() * TAU, d.between(-0.3, 1)];
    const out = Math.sqrt(1 - up * up);
    const faces = [Math.cos(a) * out, up, Math.sin(a) * out] as const;
    return { at: [x + faces[0] * 0.6, at(x, z) + 0.7 + up * 0.7, z + faces[2] * 0.6], size: d.between(0.2, 0.32), faces };
  });
}
const KINDS = (Object.keys(KIND) as Kind[])
  .filter((k) => k !== 'leafy' && k !== 'pied' && k !== 'flower' && k !== 'flame'); // the inside of crowns, coats, petals, and what is lit

export class Sample {
  readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly cam = new THREE.PerspectiveCamera(42, 1, 0.1, 2000);
  private readonly sky: Sky;
  private readonly painter: Painter;
  private readonly meadow: Meadow;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = plainRenderer(canvas);
    this.painter = new Painter(this.renderer);
    this.sky = new Sky(this.scene);
    const land = field();
    const pictures = fieldPictures(land.field, land.cover);
    const ground = new THREE.Mesh(land.ground, groundMaterial(land.field, pictures));
    ground.receiveShadow = true;
    this.meadow = new Meadow(this.scene, land.field, pictures);
    const pond = new THREE.PlaneGeometry(13, 13, 20, 20).rotateX(-Math.PI / 2);
    const corners = pond.attributes.position.count;
    pond.setAttribute('flow', new THREE.BufferAttribute(new Float32Array(corners * 4), 4));
    pond.setAttribute('fade', new THREE.BufferAttribute(new Float32Array(corners), 1));
    const water = new THREE.Mesh(pond, lakeMaterial(land.field, pictures));
    water.position.set(POND[0], 0, POND[1]);
    this.scene.add(ground, water);
    // one block, ball and roof of everything a surface can be
    KINDS.forEach((kind, k) => {
      const [x, z] = [(k % 6) * 1.9 - 5.4, k < 6 ? -4 : -1.4];
      const put = (g: THREE.BufferGeometry, y: number): void => {
        const m = dressed(g, { color: COLOUR[kind], kind });
        m.position.set(x, at(x, z) + y, z);
        m.rotation.y = 0.5;
        this.scene.add(m);
      };
      put(new THREE.BoxGeometry(1, 1, 1), 0.45);
      put(kind === 'shingle' ? new THREE.ConeGeometry(0.85, 0.7, 4) : new THREE.SphereGeometry(0.36, 24, 16), 1.3);
    });
    BUSHES.forEach(([leaf, color], k) => {
      const year = (['turning', 'evergreen', 'turning', 'blossom'] as const)[k];
      this.scene.add(foliage(bush(k * 2.2 - 4, -6.4, k + 1), color, leaf, year));
    });
  }

  draw(o: { w: number; h: number; hour: number; season: number; time?: number; from: readonly number[]; to: readonly number[] }): void {
    this.renderer.setSize(o.w, o.h, false);
    light.uTime.value = o.time ?? 0;
    setSeason(o.season);
    this.sky.set(o.hour, o.season);
    this.cam.aspect = o.w / o.h;
    this.cam.position.set(o.from[0], o.from[1], o.from[2]);
    this.cam.lookAt(o.to[0], o.to[1], o.to[2]);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    this.sky.follow(this.cam.position);
    this.meadow.update(this.cam);
    this.painter.render(this.scene, this.cam, { w: o.w, h: o.h, lamp: this.sky.now.lamp });
  }
}
