import * as THREE from 'three';
import { isle } from './isles/here.js';
import { QUIET } from './land.js';
// A second, smaller view of the valley from under the water: what the lake
// reflects. Grass and flowers are left out, and it rests when no lake is in sight.
export const uMirror = { tMirror: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMir: { value: 0 }, uMirY: { value: 0 } };
export class Mirror {
  constructor(renderer, scene, lake) { this.r = renderer; this.scene = scene; this.lake = lake; this.cam = new THREE.PerspectiveCamera(); this.cam.layers.set(1); this.cam.matrixAutoUpdate = true; this.H = 640; this.skip = 0; this.f = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.boxes = [...isle.mirror, ...QUIET.map((q) => [q.x, q.z, q.rx + 3, q.rz + 3, q.y])].map(([x, z, a, b, y]) => ({ y, box: new THREE.Box3(new THREE.Vector3(x - a, y - 0.1, z - b), new THREE.Vector3(x + a, y + 0.1, z + b)) })); this.v = new THREE.Vector3(); this.p = new THREE.Plane(); this.q = new THREE.Vector4(); this.c = new THREE.Vector4(); }
  update(cam, every = 1) {
    this.f.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const at = this.boxes.filter((b) => cam.position.y > b.y + 0.05 && this.f.intersectsBox(b.box)).sort((a, b) => a.box.distanceToPoint(cam.position) - b.box.distanceToPoint(cam.position))[0]; if (!at || this.H < 1) { uMirror.uMir.value = 0; return; } if (this.skip++ % every && this.t && uMirror.uMirY.value === at.y) { uMirror.uMir.value = 1; return; } const Y = uMirror.uMirY.value = at.y;
    const w = Math.round(this.H * cam.aspect); if (!this.t || this.t.width !== w || this.t.height !== this.H) { this.t?.dispose(); this.t = new THREE.WebGLRenderTarget(w, this.H, { type: THREE.HalfFloatType }); uMirror.tMirror.value = this.t.texture; }
    const k = this.cam, d = cam.getWorldDirection(this.v); k.position.set(cam.position.x, 2 * Y - cam.position.y, cam.position.z); k.up.set(0, 1, 0).applyQuaternion(cam.quaternion); k.up.y *= -1; k.up.negate(); k.up.set(-k.up.x, -k.up.y, -k.up.z); k.lookAt(k.position.x + d.x, k.position.y - d.y, k.position.z + d.z); k.projectionMatrix.copy(cam.projectionMatrix); k.near = cam.near; k.far = cam.far; k.updateMatrixWorld(); k.matrixWorldInverse.copy(k.matrixWorld).invert();
    uMirror.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
    // cut away everything below the surface
    this.p.setComponents(0, 1, 0, 0.03 - Y).applyMatrix4(k.matrixWorldInverse); const c = this.c.set(this.p.normal.x, this.p.normal.y, this.p.normal.z, this.p.constant), P = k.projectionMatrix.elements, q = this.q; q.set((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w; k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
    const r = this.r, au = r.shadowMap.autoUpdate; uMirror.uMir.value = 0; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.t); r.clear(); r.render(this.scene, k); r.setRenderTarget(null); r.shadowMap.autoUpdate = au; uMirror.uMir.value = 1;
  }
}
export const reflects = (...l) => l.forEach((o) => o.traverse((q) => q.layers.enable(1)));
