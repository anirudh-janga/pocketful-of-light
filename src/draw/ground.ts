import * as THREE from 'three';
import type { Land } from '../map/land.ts';
import { CELL } from '../map/land.ts';
import type { Cover } from '../map/colours.ts';
import { smooth } from '../lib/numbers.ts';
import { adapt, light } from './light.ts';
import { FINE, GUST } from './shaders/wind.ts';
import { FAR_MARKS, NEAR_MARKS } from './shaders/land.ts';
// The ground you walk on, and the mountains it runs on into.

/** The land as pictures, for the graphics chip to look things up in. */
export interface LandPictures { tH: { value: THREE.Texture }; tCol: { value: THREE.Texture }; tMap: { value: THREE.Texture } }

export const landGlsl = (land: Land): string => {
  const from = land.start.toFixed(3);
  const last = `${land.count - 1}.`;
  return `uniform highp sampler2D tH; uniform sampler2D tCol,tMap;
  float ground(vec2 p){ vec2 g=clamp((p-vec2(${from}))/${CELL},vec2(0.),vec2(${last})-.001);
  ivec2 i=ivec2(g); vec2 f=g-vec2(i);
  float a=texelFetch(tH,i,0).r,b=texelFetch(tH,i+ivec2(1,0),0).r;
  float c=texelFetch(tH,i+ivec2(0,1),0).r,d=texelFetch(tH,i+ivec2(1,1),0).r;
  return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
  vec2 landUv(vec2 p){ return ((p-vec2(${from}))/${CELL}+.5)/${land.count}.; }`;
};

export function landPictures(land: Land, cover: Cover): LandPictures {
  const n = land.count;
  const soft = (d: Uint8Array): THREE.DataTexture => {
    const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  const height = new THREE.DataTexture(land.height as Float32Array<ArrayBuffer>, n, n, THREE.RedFormat, THREE.FloatType);
  height.minFilter = height.magFilter = THREE.NearestFilter;
  height.needsUpdate = true;
  const tCol = soft(cover.grass);
  tCol.colorSpace = THREE.SRGBColorSpace;
  return { tH: { value: height }, tCol: { value: tCol }, tMap: { value: soft(cover.map) } };
}

const seasons = { uTime: light.uTime, uSnow: light.uSnow, uAutumn: light.uAutumn };
const TILE = 48; // spots to a side of each piece, so that what is out of view costs nothing

export function groundMesh(land: Land, cover: Cover, pictures: LandPictures): THREE.Group {
  const n = land.count;
  const position = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      position.set([land.start + i * CELL, land.height[j * n + i], land.start + j * CELL], (j * n + i) * 3);
    }
  }
  const head = `#include <common>\n${GUST}\n${FINE}\n${landGlsl(land)}
    varying vec3 vW; uniform float uLamp,uSnow,uAutumn;`;
  const material = adapt(new THREE.MeshLambertMaterial({ vertexColors: true }), `ground${n}`,
    { ...seasons, ...pictures, uLamp: light.uLamp }, [
      ['vertexShader', '#include <common>', '#include <common>\nvarying vec3 vW;'],
      ['vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'],
      ['fragmentShader', '#include <common>', head],
      ['fragmentShader', '#include <color_fragment>', `#include <color_fragment>\n${NEAR_MARKS}`],
    ]);
  const shared = {
    position: new THREE.BufferAttribute(position, 3), normal: new THREE.BufferAttribute(cover.normal, 3),
    color: new THREE.BufferAttribute(cover.ground, 3),
  };
  const group = new THREE.Group();
  for (let b = 0; b < n - 1; b += TILE) {
    for (let a = 0; a < n - 1; a += TILE) group.add(tile(land, shared, a, b, material));
  }
  return group;
}

function tile(land: Land, shared: Record<string, THREE.BufferAttribute>, a: number, b: number, material: THREE.Material): THREE.Mesh {
  const n = land.count;
  const index: number[] = [];
  let low = Infinity;
  let high = -Infinity;
  for (let j = b; j < Math.min(b + TILE, n - 1); j++) {
    for (let i = a; i < Math.min(a + TILE, n - 1); i++) {
      const k = j * n + i;
      index.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      low = Math.min(low, land.height[k], land.height[k + n + 1]);
      high = Math.max(high, land.height[k], land.height[k + n + 1]);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list] of Object.entries(shared)) g.setAttribute(name, list);
  g.setIndex(index);
  const half = (TILE / 2) * CELL;
  const middle = new THREE.Vector3(land.start + a * CELL + half, (low + high) / 2, land.start + b * CELL + half);
  g.boundingSphere = new THREE.Sphere(middle, Math.hypot(half, half, (high - low) / 2) + 1);
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = m.castShadow = true;
  m.layers.enable(1);
  return m;
}

const ROUND = 760;
const RINGS = 120;
/** The mountains all round: the same land carried on outwards, in rings. */
export function mountainMesh(land: Land): THREE.Mesh {
  const { map } = land;
  const half = map.wide / 2;
  const position = new Float32Array((RINGS + 1) * ROUND * 3);
  const ice = new Float32Array((RINGS + 1) * ROUND);
  for (let r = 0; r <= RINGS; r++) {
    const k = 0.985 + 2.6 * (r / RINGS) ** 1.35;
    for (let a = 0; a < ROUND; a++) {
      const t = (a / ROUND) * 4;
      const u = (t % 1) * 2 - 1;
      const [ex, ez] = [[u, -1], [1, u], [-u, 1], [-1, -u]][Math.floor(t)];
      const f = 1 - (Math.hypot(1, u) - 1) * 0.6 * smooth(1, 2.2, k); // a square that turns into a ring
      const [x, z] = [ex * half * k * f, ez * half * k * f];
      const i = r * ROUND + a;
      position.set([x, map.terrain(x, z) - (r < 2 ? 0.7 : 0), z], i * 3);
      ice[i] = map.ice(x, z);
    }
  }
  const index: number[] = [];
  for (let r = 0; r < RINGS; r++) {
    for (let a = 0; a < ROUND; a++) {
      const p = r * ROUND + a;
      const q = r * ROUND + ((a + 1) % ROUND);
      index.push(p, q, p + ROUND, q, q + ROUND, p + ROUND);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('ice', new THREE.BufferAttribute(ice, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(ROUND * 40) < 0) { // wound the wrong way
    g.setIndex(index.map((_, i) => index[i - (i % 3) + [0, 2, 1][i % 3]]));
    g.computeVertexNormals();
  }
  const m = new THREE.Mesh(g, adapt(new THREE.MeshLambertMaterial(), 'mountains', seasons, [
    ['vertexShader', '#include <common>', '#include <common>\nattribute float ice; varying float vIce; varying vec3 vW,vNo;'],
    ['vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vNo=normal; vIce=ice;'],
    ['fragmentShader', '#include <common>', `#include <common>\n${GUST}\n${FINE}
      varying vec3 vW,vNo; varying float vIce; uniform float uSnow,uAutumn;`],
    ['fragmentShader', '#include <color_fragment>', FAR_MARKS],
  ]));
  m.frustumCulled = false;
  m.layers.enable(1);
  return m;
}
