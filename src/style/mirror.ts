import * as THREE from 'three';
// A second, smaller view of the land from under the water: what the lake reflects. Grass
// and flowers are left out, and it rests when the lake is not in sight.
export const reflection = {
  tMirror: { value: null as THREE.Texture | null }, uMirM: { value: new THREE.Matrix4() }, uMir: { value: 0 }, uMirY: { value: 0 },
};

export class Mirror {
  /** how many dots tall; 0 to leave it out */
  high = 640;
  private readonly r: THREE.WebGLRenderer;
  private readonly box: THREE.Box3;
  private readonly cam = new THREE.PerspectiveCamera();
  private to: THREE.WebGLRenderTarget | null = null;
  private readonly frustum = new THREE.Frustum();
  private readonly m = new THREE.Matrix4();
  private readonly plane = new THREE.Plane();

  constructor(renderer: THREE.WebGLRenderer, lake: THREE.Box3) {
    this.r = renderer;
    this.box = lake;
    this.cam.layers.set(1);
  }

  update(scene: THREE.Scene, eye: THREE.PerspectiveCamera): void {
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
    const y = this.box.max.y;
    reflection.uMir.value = 0;
    if (this.high < 1 || eye.position.y < y + 0.05 || !this.frustum.intersectsBox(this.box)) return;
    reflection.uMirY.value = y;
    const wide = Math.round(this.high * eye.aspect);
    if (!this.to || this.to.width !== wide || this.to.height !== this.high) {
      this.to?.dispose();
      this.to = new THREE.WebGLRenderTarget(wide, this.high, { type: THREE.HalfFloatType });
      reflection.tMirror.value = this.to.texture;
    }
    this.look(eye, y);
    const { r } = this;
    const shadows = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.to);
    r.clear();
    r.render(scene, this.cam);
    r.setRenderTarget(null);
    r.shadowMap.autoUpdate = shadows;
    reflection.uMir.value = 1;
  }

  /** Puts the camera as far below the water as you are above it. */
  private look(eye: THREE.PerspectiveCamera, y: number): void {
    const k = this.cam;
    const way = eye.getWorldDirection(new THREE.Vector3());
    k.position.set(eye.position.x, 2 * y - eye.position.y, eye.position.z);
    k.up.set(0, 1, 0).applyQuaternion(eye.quaternion);
    k.up.y = -k.up.y;
    k.lookAt(k.position.x + way.x, k.position.y - way.y, k.position.z + way.z);
    k.projectionMatrix.copy(eye.projectionMatrix);
    k.near = eye.near;
    k.far = eye.far;
    k.updateMatrixWorld();
    k.matrixWorldInverse.copy(k.matrixWorld).invert();
    reflection.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
    // cut away everything below the surface
    this.plane.setComponents(0, 1, 0, 0.03 - y).applyMatrix4(k.matrixWorldInverse);
    const { normal: n, constant } = this.plane;
    const p = k.projectionMatrix.elements;
    const corner = new THREE.Vector4((Math.sign(n.x) + p[8]) / p[0], (Math.sign(n.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    const c = new THREE.Vector4(n.x, n.y, n.z, constant);
    c.multiplyScalar(2 / c.dot(corner));
    [p[2], p[6], p[10], p[14]] = [c.x, c.y, c.z + 1, c.w];
    k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
  }
}
