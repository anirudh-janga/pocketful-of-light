import * as THREE from 'three';
import { clamp } from '../lib/numbers.ts';
import { METRES } from '../core/thing.ts';
import { Painter, Sky, light, plainRenderer, setSeason } from '../style/index.ts';
import type { Entry, Made, Numbers } from './entry.ts';
// An empty stage under the game's own sky, sun and pencil. One thing stands in the
// middle; you turn it, come closer, or move it aside.
const HIGH = 1500; // most dots from top to bottom
const FIELD = 38;

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly cam = new THREE.PerspectiveCamera(FIELD, 1.5, 0.02, 1600);
  readonly sky: Sky;
  readonly painter: Painter;
  readonly target = new THREE.Vector3();
  hour = 11;
  season = 1;
  playing = true;
  t = 0;
  dist = 1;
  made: (Made & { entry: Entry }) | null = null;
  /** in metres: long, wide, high */
  metres: Numbers | null = null;
  private bare = false;
  private dt = 0;
  private turn = 0;
  private high = 0;
  private radius = 1;
  private readonly box = new THREE.Box3();
  private readonly floor: THREE.Mesh;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = plainRenderer(canvas);
    this.cam.layers.enable(1);
    this.sky = new Sky(this.scene);
    this.painter = new Painter(this.renderer);
    // nothing but the shadow is drawn on the floor
    const shade = new THREE.ShadowMaterial({ opacity: 0.22, depthWrite: false });
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64), shade);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);
  }

  show(entry: Entry, look = 0, act = ''): void {
    this.clear();
    this.bare = false;
    this.t = 0;
    const made = (this.made = { ...entry.make(look), entry });
    if (!made.keep) made.object.traverse((o) => { o.layers.enable(1); }); // the land knows for itself what is reflected
    Object.assign(made, act && made.act?.(act));
    this.scene.add(made.object);
    this.sky.clouds.visible = !!entry.sky;
    this.painter.clouds.value = entry.sky ? 1 : 0;
    light.uThick.value = light.uWide.value = 1;
    made.update?.(0, 0);
    made.object.updateMatrixWorld(true);
    this.measure(made);
    this.home();
  }

  /** Asks for one of the things it can do. If it needs more room, the camera steps back. */
  act(id: string): void {
    const space = this.made?.act?.(id);
    if (!space || !this.made) return;
    const { turn, high } = this;
    Object.assign(this.made, space);
    this.measure(this.made);
    this.home();
    Object.assign(this, { turn, high });
  }

  /** Puts it on another ground. Nothing but its shadow shows on the flat one. */
  stand(ground: string): void {
    this.made?.stand?.(ground);
    this.bare = ground !== '';
    this.floor.visible = !this.bare && this.made?.entry.ground !== false;
  }

  clear(): void {
    const { made } = this;
    if (!made) return;
    made.act?.('');
    made.object.removeFromParent();
    if (!made.keep) made.object.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    made.forget?.();
    this.made = null;
  }

  /** How large the thing is, without its smoke or its beam of light. */
  private measure(made: Made): void {
    const { box } = this;
    if (made.size) {
      const [w, h, d] = made.size;
      const [x, y, z] = made.middle ?? [0, h / 2, 0];
      box.setFromCenterAndSize(new THREE.Vector3(x, y, z), new THREE.Vector3(w, h, d));
    } else bounds(made.object, box.makeEmpty());
    const size = box.getSize(new THREE.Vector3());
    this.radius = Math.max(0.05, size.length() / 2);
    this.metres = made.told ?? [size.x * METRES, size.z * METRES, size.y * METRES];
  }

  /** Back to the first view. */
  home(): void {
    const { made } = this;
    if (!made) return;
    const { entry } = made;
    if (entry.inside) {
      const look = made.look ?? [0, 0];
      this.target.set(...(made.eye ?? [0, 0.5, 0]));
      this.turn = look[0] + Math.PI;
      this.high = -look[1];
      this.dist = 0.04;
    } else {
      this.box.getCenter(this.target);
      [this.turn, this.high] = entry.from ?? [0.6, 0.2];
      this.dist = this.fits();
    }
    this.floor.visible = !this.bare && entry.ground !== false;
    this.floor.position.y = Math.min(0, this.box.min.y) - 0.002;
    this.floor.scale.setScalar(this.radius * 4);
  }

  /** From how far away the whole thing is in view. */
  private fits(): number {
    const tall = Math.tan((FIELD * Math.PI) / 360);
    return (this.radius * 0.95) / Math.sin(Math.atan(Math.min(tall, tall * this.cam.aspect)));
  }

  orbit(dx: number, dy: number): void {
    const way = this.dist < 0.15 ? -0.5 : 1; // inside, you turn your head instead
    this.turn -= dx * 0.006 * way;
    this.high = clamp(this.high + dy * 0.005 * way, -1.5, 1.5);
  }
  pan(dx: number, dy: number): void {
    const step = (Math.max(this.dist, 0.4) * 0.7) / this.renderer.domElement.clientHeight;
    const side = new THREE.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 1);
    this.target.addScaledVector(side, -dx * step).addScaledVector(up, dy * step);
  }
  zoom(by: number): void {
    this.dist = clamp(this.dist * by, this.made?.entry.inside ? 0.04 : this.radius * 0.08, this.radius * 40);
  }

  resize(): void {
    const c = this.renderer.domElement;
    const box = c.parentElement!.getBoundingClientRect();
    const h = Math.round(Math.min(HIGH, box.height * devicePixelRatio));
    const w = Math.round((h * box.width) / box.height);
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }

  step(dt: number): void {
    this.dt = this.playing ? dt : 0;
    this.t += this.dt;
    light.uTime.value = this.t;
    this.made?.update?.(this.t, this.dt);
  }

  private aim(): void {
    const { cam, made } = this;
    const driven = made?.drive?.(this.t);
    if (driven) {
      cam.position.set(...driven.at);
      cam.lookAt(...driven.to);
    } else {
      const flat = Math.cos(this.high) * this.dist;
      cam.position.set(Math.sin(this.turn) * flat, Math.sin(this.high) * this.dist, Math.cos(this.turn) * flat).add(this.target);
      if (made?.floor) cam.position.y = Math.max(cam.position.y, made.floor(cam.position.x, cam.position.z) + 0.15);
      cam.lookAt(this.target);
    }
    const near = driven ? 0.04 : clamp(this.dist * 0.05, 0.004, 0.1);
    if (cam.near !== near) {
      cam.near = near;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }

  draw(): void {
    const { cam, made } = this;
    this.aim();
    const own = made?.light?.(this.t);
    const season = own?.season ?? this.season;
    setSeason(season, own?.ice);
    const hour = own?.hour ?? this.hour;
    this.sky.set(hour, season);
    // The flat floor has no depth, so mist would lie over the shadow on it as thick as over the sky far behind.
    if (this.floor.visible) light.uMist.value = 0;
    this.sky.follow(cam.position);
    const { width: w, height: h } = this.renderer.domElement;
    made?.view?.({ cam, high: h, dt: this.dt, t: this.t, hour, season, scene: this.scene, renderer: this.renderer });
    this.painter.small = this.radius < 0.6 || !!made?.entry.inside;
    this.painter.render(this.scene, cam, { w, h, lamp: this.sky.now.lamp });
  }
}

function bounds(o: THREE.Object3D, box: THREE.Box3): void {
  const material = (o as THREE.Mesh).material as THREE.Material | undefined;
  if (o.userData.air || (material && material.blending !== THREE.NormalBlending)) return; // smoke, light
  if (o instanceof THREE.Mesh && !o.geometry.isInstancedBufferGeometry) {
    const own = o instanceof THREE.InstancedMesh ? o : o.geometry;
    own.computeBoundingBox();
    box.union(own.boundingBox!.clone().applyMatrix4(o.matrixWorld));
  }
  for (const c of o.children) bounds(c, box);
}
