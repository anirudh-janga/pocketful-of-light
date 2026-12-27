import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { windowMat } from './mats.js';
import { C } from './util.js';
export const M = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
export const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 12), CONE = new THREE.ConeGeometry(1, 1, 12), BALL = new THREE.SphereGeometry(1, 14, 10), STONE = new THREE.DodecahedronGeometry(1, 0);
export const solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
// Gathers many small shapes into a few big meshes, split into tiles of land so
// that whatever is out of view costs nothing.
export class Solid {
  constructor(tile = 36) { this.tile = tile; this.g = new Map(); this.lit = new Map(); }
  put(geo, color, m, lit) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); g.deleteAttribute('uv'); const n = g.attributes.position.count, c = C(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const e = m.elements, k = Math.round(e[12] / this.tile) + ',' + Math.round(e[14] / this.tile), to = lit ? this.lit : this.g; to.has(k) ? to.get(k).push(g) : to.set(k, [g]);
  }
  mesh() { const grp = new THREE.Group(); for (const l of this.g.values()) { const m = new THREE.Mesh(mergeGeometries(l), solidMat); m.castShadow = m.receiveShadow = true; grp.add(m); } for (const l of this.lit.values()) grp.add(new THREE.Mesh(mergeGeometries(l), windowMat)); return grp; }
}
