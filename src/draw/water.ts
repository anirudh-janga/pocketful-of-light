import * as THREE from 'three';
import type { Land } from '../map/land.ts';
import type { Stream } from '../map/streams.ts';
import { clamp, smooth } from '../lib/numbers.ts';
import { light } from './light.ts';
import { landGlsl } from './ground.ts';
import type { LandPictures } from './ground.ts';
import { reflection } from './mirror.ts';
import { RUNNING, WATER_VERTEX, lakeWater } from './shaders/water.ts';
// The lake, cut to its own shore, and a ribbon of running water along every stream.
const colours = { uDeep: { value: new THREE.Color('#2f7f9e') }, uShal: { value: new THREE.Color('#6cc3bd') } };
const nobody = { value: Array.from({ length: 5 }, () => new THREE.Vector4(1e4, 1e4, 1, 0)) };

export interface Water { group: THREE.Group; box: THREE.Box3 }

export function waterOf(land: Land, pictures: LandPictures): Water {
  const group = new THREE.Group();
  const { mesh, box } = lakeSheet(land, pictures);
  group.add(mesh);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...light, ...colours }, side: THREE.DoubleSide, transparent: true, vertexShader: WATER_VERTEX, fragmentShader: RUNNING,
  });
  for (const s of land.streams) group.add(new THREE.Mesh(ribbon(land, s), material));
  return { group, box };
}

function lakeSheet(land: Land, pictures: LandPictures): { mesh: THREE.Mesh; box: THREE.Box3 } {
  const { lake } = land.map;
  const STEP = 0.6;
  const edge = land.map.wide / 2;
  const box = new THREE.Box3();
  // find it first, coarsely
  for (let x = -edge; x < edge; x += 2) {
    for (let z = -edge; z < edge; z += 2) if (lake(x, z) < 0) box.expandByPoint(new THREE.Vector3(x, 0, z));
  }
  box.expandByVector(new THREE.Vector3(4, 0.1, 4));
  const [wide, deep] = [Math.ceil((box.max.x - box.min.x) / STEP), Math.ceil((box.max.z - box.min.z) / STEP)];
  const position: number[] = [];
  const wet: boolean[] = [];
  for (let j = 0; j <= deep; j++) {
    for (let i = 0; i <= wide; i++) {
      const [x, z] = [box.min.x + i * STEP, box.min.z + j * STEP];
      position.push(x, 0, z);
      wet.push(lake(x, z) < 1.2); // the ground hides the rest
    }
  }
  const index: number[] = [];
  for (let j = 0; j < deep; j++) {
    for (let i = 0; i < wide; i++) {
      const k = j * (wide + 1) + i;
      if (wet[k] || wet[k + 1] || wet[k + wide + 1] || wet[k + wide + 2]) {
        index.push(k, k + wide + 1, k + 1, k + 1, k + wide + 1, k + wide + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('flow', new THREE.BufferAttribute(new Float32Array((position.length / 3) * 4), 4));
  g.setAttribute('fade', new THREE.BufferAttribute(new Float32Array(position.length / 3), 1));
  g.setIndex(index);
  const uniforms = {
    ...light, ...pictures, ...colours, ...reflection, uBoats: nobody, uY: { value: 0 }, uCalm: { value: 1 }, uIce: { value: 0 },
    uSurf: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: WATER_VERTEX, fragmentShader: lakeWater(landGlsl(land)) });
  box.max.y = 0;
  return { mesh: new THREE.Mesh(g, material), box };
}

const ACROSS = [-1, -0.33, 0.33, 1] as const;
/** x across, y how far along, z how steep, w how wide. */
function ribbon(land: Land, s: Stream): THREE.BufferGeometry {
  const { spots } = s;
  const position: number[] = [];
  const flow: number[] = [];
  const fade: number[] = [];
  const index: number[] = [];
  let far = 0;
  spots.forEach((p, i) => {
    const [a, b] = [spots[Math.max(0, i - 1)], spots[Math.min(spots.length - 1, i + 1)]];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const long = Math.hypot(dx, dz) || 1;
    if (i) far += Math.hypot(p.x - spots[i - 1].x, p.z - spots[i - 1].z);
    const steep = clamp(((a.y - b.y) / long - 0.12) * 1.6);
    const shore = land.map.lake(p.x, p.z);
    const melts = smooth(1.2, -1.6, shore); // into the lake
    for (const side of ACROSS) {
      const off = side * p.half * 1.04;
      position.push(p.x - (dz / long) * off, p.y + steep * 0.12, p.z + (dx / long) * off);
      flow.push(side, far, steep, p.half);
      fade.push(melts);
    }
    if (!i) return;
    for (let k = 0; k < 3; k++) {
      const q = i * 4 + k;
      index.push(q - 4, q - 3, q, q - 3, q + 1, q);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 4));
  g.setAttribute('fade', new THREE.Float32BufferAttribute(fade, 1));
  g.setIndex(index);
  return g;
}
