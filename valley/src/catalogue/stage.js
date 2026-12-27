import * as THREE from 'three';
import { buildSky, DAYLIGHT } from '../sky.js';
import { Painter, develop } from '../paint.js';
import { light } from '../light.js';
import { setGround } from '../solid.js';
import { reflects } from '../mirror.js';
// An empty stage under the game's own sky, sun and pencil. One thing stands in the
// middle; you turn it, come closer, or move it aside.
const METRES = 3; // one unit is about this many
const HIGH = 1500; // most dots from top to bottom
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export class Stage {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.setPixelRatio(1);
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(38, 1.5, 0.02, 1600);
    this.cam.layers.enable(1);
    this.sky = buildSky(this.scene);
    this.sky.clouds.visible = false;
    this.painter = new Painter(r);
    this.painter.u.uClouds.value = 0; // no cloud passes over
    setGround(() => 0);
    // nothing but the shadow is drawn on the floor
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShadowMaterial({ opacity: 0.22, depthWrite: false }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);
    this.target = new THREE.Vector3();
    this.right = new THREE.Vector3();
    this.up = new THREE.Vector3();
    this.t = 0;
    this.hour = 11;
    this.playing = true;
  }

  show(entry, look = 0, act = '') {
    this.clear();
    this.t = 0;
    const made = this.made = { entry, ...entry.make(look) };
    reflects(made.object);
    Object.assign(made, act && made.act?.(act));
    this.scene.add(made.object);
    made.update?.(0, 0);
    made.object.updateMatrixWorld(true);
    this.measure(made);
    this.home();
    return made;
  }
  // asks for one of the things it can do
  // it may need more room for it, and then the camera steps back
  act(id) {
    const space = this.made.act?.(id);
    if (!space) return;
    const { turn, high } = this;
    Object.assign(this.made, space);
    this.measure(this.made);
    this.home();
    Object.assign(this, { turn, high });
  }
  clear() {
    if (!this.made) return;
    this.made.act?.('');
    this.made.object.removeFromParent();
    this.made.object.traverse((o) => o.geometry?.dispose());
    this.made.forget?.();
    this.made = null;
  }
  // how large the thing is, without its smoke or its beam of light
  measure(made) {
    const box = new THREE.Box3(), one = new THREE.Box3();
    if (made.size) {
      const [w, h, d] = made.size, [x, y, z] = made.middle || [0, h / 2, 0];
      box.setFromCenterAndSize(new THREE.Vector3(x, y, z), new THREE.Vector3(w, h, d));
    } else {
      const add = (o) => {
        if (o.userData.air || (o.material && o.material.blending !== THREE.NormalBlending)) return; // smoke, light
        if (o.isMesh && !o.geometry.isInstancedBufferGeometry) {
          if (o.isInstancedMesh) o.computeBoundingBox();
          else o.geometry.computeBoundingBox();
          box.union(one.copy(o.isInstancedMesh ? o.boundingBox : o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
        }
        o.children.forEach(add);
      };
      add(made.object);
    }
    this.box = box;
    this.size = box.getSize(new THREE.Vector3());
    this.radius = Math.max(0.05, this.size.length() / 2);
    // the size to tell people: not of the empty room an animal is given to move in
    const told = made.body || (made.size && !made.exact ? null : this.size);
    this.metres = told && told.clone().multiplyScalar(METRES);
  }
  // back to the first view
  home() {
    const { entry, eye, look } = this.made;
    if (entry.inside) {
      this.target.copy(eye);
      this.turn = look[0] + Math.PI;
      this.high = -look[1];
      this.dist = 0.04;
    } else {
      this.box.getCenter(this.target);
      [this.turn, this.high] = entry.from || [0.6, 0.2];
      this.dist = this.fits();
    }
    this.floor.visible = entry.ground !== false;
    this.floor.position.y = Math.min(0, this.box.min.y) - 0.002;
    this.floor.scale.setScalar(this.radius * 4);
  }
  // from how far away the whole thing is in view
  fits() {
    const tall = Math.tan((this.cam.fov * Math.PI) / 360), wide = tall * this.cam.aspect;
    return (this.radius * 0.95) / Math.sin(Math.atan(Math.min(tall, wide)));
  }

  orbit(dx, dy) {
    const within = this.dist < 0.15, way = within ? -0.5 : 1; // inside, you turn your head instead
    this.turn -= dx * 0.006 * way;
    this.high = clamp(this.high + dy * 0.005 * way, -1.5, 1.5);
  }
  pan(dx, dy) {
    const step = (Math.max(this.dist, 0.4) * 0.7) / this.renderer.domElement.clientHeight;
    this.right.setFromMatrixColumn(this.cam.matrixWorld, 0);
    this.up.setFromMatrixColumn(this.cam.matrixWorld, 1);
    this.target.addScaledVector(this.right, -dx * step).addScaledVector(this.up, dy * step);
  }
  zoom(by) {
    this.dist = clamp(this.dist * by, this.made?.entry.inside ? 0.04 : this.radius * 0.08, this.radius * 9);
  }

  resize() {
    const c = this.renderer.domElement, box = c.parentElement.getBoundingClientRect();
    const h = Math.round(Math.min(HIGH, box.height * devicePixelRatio)), w = Math.round((h * box.width) / box.height);
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  step(dt) {
    if (!this.playing) dt = 0;
    this.t += dt;
    light.uTime.value = this.t;
    this.made?.update?.(this.t, dt);
  }
  draw() {
    const { cam, made } = this, flat = Math.cos(this.high) * this.dist;
    cam.position.set(Math.sin(this.turn) * flat, Math.sin(this.high) * this.dist, Math.cos(this.turn) * flat).add(this.target);
    cam.lookAt(this.target);
    const near = clamp(this.dist * 0.05, 0.004, 0.1);
    if (cam.near !== near) {
      cam.near = near;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
    this.sky.set(this.hour);
    this.sky.follow(cam.position);
    made?.view?.(cam);
    this.painter.small = this.radius < 0.6 || !!made?.entry.inside;
    const { width: w, height: h } = this.renderer.domElement;
    this.painter.render(this.scene, cam, 'film', { w, h, ...develop(DAYLIGHT.lamp) });
  }
}
