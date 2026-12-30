import * as THREE from 'three';
import { clamp } from '../lib/numbers.ts';
import { apply } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { light } from '../style/index.ts';
import { COACH, ENGINE, SEAT } from '../things/train.ts';
import { standing } from '../world/timetable.ts';
import type { World } from '../world/world.ts';
import { Reach } from './reach.ts';
import type { Offer, Sight } from './reach.ts';
import { EYE, PACE, Paths } from './walk.ts';
// You, and what your eyes see. Either on foot, or in a seat by a window. From the train
// you can also look at it from outside. What you want comes in as wishes, not keys.
export interface Wishes { ahead: number; aside: number; hurry: boolean }
export type Way = 'eyes' | 'beside' | 'above';
export const WAYS: readonly Way[] = ['eyes', 'beside', 'above'];

const FIELD = 52; // degrees from top to bottom, before any zoom
const REACH = 3.4; // how near a carriage has to be to step in

export class Explorer {
  readonly camera = new THREE.PerspectiveCamera(FIELD, 1.6, 0.05, 1600);
  readonly paths: Paths;
  readonly reach: Reach;
  way: Way = 'eyes';
  zoom = 1;
  private readonly world: World;
  private y: number;
  private seen: number; // your eyes follow your feet a little behind, so that steps are not felt
  private speed = 0;
  /** round the train, when you look from outside */
  private round = { turn: 0.9, high: 0.2 };
  private readonly prints: [x: number, z: number][] = [];

  constructor(world: World) {
    this.world = world;
    this.paths = new Paths(world.site).learn(world);
    this.reach = new Reach(world);
    const { you } = world.state;
    this.y = this.paths.floor(you.x, you.z, 1e3) ?? world.land.at(you.x, you.z);
    this.seen = this.y;
    this.camera.layers.enable(1);
  }

  look(dx: number, dy: number): void {
    const { you } = this.world.state;
    const by = 1 / this.zoom;
    if (this.way === 'eyes') {
      you.turn -= dx * by;
      you.pitch = clamp(you.pitch - dy * by, -1.35, 1.35);
    } else this.round = { turn: this.round.turn - dx, high: clamp(this.round.high + dy, 0.02, 1.2) };
  }
  zoomBy(times: number): void {
    this.zoom = clamp(this.zoom * times, 1, 7);
  }

  /** What there is to do here, if anything. */
  offer(): Offer | null {
    const { state, land } = this.world;
    const stands = standing(land.railway, state.time);
    if (state.you.aboard) return stands ? { text: 'Get off here', act: () => this.leave(), at: this.coachMiddle() } : null;
    if (this.way !== 'eyes') return null;
    const near = this.reach.offer(this.sight());
    if (near || !stands || this.coachGap() > REACH) return near;
    return { text: 'Get on the train', act: () => this.board(), at: this.coachMiddle() };
  }
  /** A tap or a click on the picture, from -1 to 1 across and up. */
  tap(x: number, y: number): void {
    if (this.world.state.you.aboard || this.way !== 'eyes') return;
    this.reach.tap(this.sight(x, y));
  }
  /** Where you look from, and which way: straight on, or through a spot on the picture. */
  private sight(x = 0, y = 0): Sight {
    const { position } = this.camera;
    const way = new THREE.Vector3(x, y, 0.5).unproject(this.camera).sub(position).normalize();
    return { from: [position.x, position.y, position.z], way: [way.x, way.y, way.z] };
  }
  private coachMiddle(): V3 {
    return apply(this.middle().elements, [0, 0.8, 0]);
  }

  private middle(): THREE.Matrix4 {
    const coach = this.world.beings.filter((b) => b.thing.id === 'coach')[1] ?? this.world.beings.find((b) => b.thing.id === 'coach');
    return new THREE.Matrix4().fromArray(coach?.at ?? new THREE.Matrix4().elements);
  }
  private coachGap(): number {
    const { you } = this.world.state;
    return Math.min(...this.world.beings.filter((b) => b.thing.id === 'coach').map((b) => Math.hypot(b.at[12] - you.x, b.at[14] - you.z)), Infinity);
  }
  /** Takes your seat by the window. A visit begins there, and so does every ride. */
  board(): void {
    const { you } = this.world.state;
    you.aboard = true;
    you.turn = -Math.PI / 2; // out of the window, over the lake
    you.pitch = -0.05;
    this.zoom = 1;
  }
  private leave(): void {
    const { state, land } = this.world;
    const p = this.world.senses().rail(ENGINE + COACH * 1.5);
    const facing = Math.atan2(this.forward().x, this.forward().z);
    Object.assign(state.you, { aboard: false, x: p.x + Math.cos(p.turn) * 1.3, z: p.z - Math.sin(p.turn) * 1.3, turn: facing + Math.PI });
    this.way = 'eyes';
    this.y = this.paths.floor(state.you.x, state.you.z, p.y) ?? land.at(state.you.x, state.you.z);
    this.seen = this.y;
  }
  nextWay(): void {
    if (this.world.state.you.aboard || this.way !== 'eyes') this.way = WAYS[(WAYS.indexOf(this.way) + 1) % WAYS.length];
    this.zoom = 1;
  }

  private forward(): THREE.Vector3 {
    return this.camera.getWorldDirection(new THREE.Vector3());
  }

  /** Moves you on, and leaves footprints for the grass to part round. */
  step(dt: number, w: Wishes): void {
    const { you } = this.world.state;
    const wanted = you.aboard ? 0 : Math.min(1, Math.hypot(w.ahead, w.aside)) * PACE * (w.hurry ? 2.4 : 1);
    this.speed += (wanted - this.speed) * (1 - Math.exp(-dt * 8));
    if (wanted > 0) {
      const [s, c] = [Math.sin(you.turn), Math.cos(you.turn)];
      const long = Math.hypot(w.ahead, w.aside) || 1;
      const by = (this.speed * dt) / long;
      const next = this.paths.walk({ x: you.x, y: this.y, z: you.z }, (-s * w.ahead + c * w.aside) * by, (-c * w.ahead - s * w.aside) * by);
      [you.x, you.z, this.y] = [next.x, next.z, next.y];
    }
    this.seen += (this.y - this.seen) * (1 - Math.exp(-dt * 9));
    this.tread(!you.aboard);
  }

  private tread(afoot: boolean): void {
    const feet = light.uFeet.value;
    const { you } = this.world.state;
    if (!afoot) {
      for (const f of feet) f.z = Math.max(0, f.z - 0.02);
      return;
    }
    const last = this.prints[0];
    if (!last || Math.hypot(last[0] - you.x, last[1] - you.z) > 0.35) this.prints.unshift([you.x, you.z]);
    this.prints.length = Math.min(this.prints.length, feet.length - 1);
    feet[0].set(you.x, you.z, 1, 0.55);
    this.prints.forEach(([x, z], k) => feet[k + 1].set(x, z, Math.max(0, 0.8 - k * 0.17), 0.45));
  }

  /** Puts the camera where your eyes are. */
  aim(aspect: number): THREE.PerspectiveCamera {
    const { camera } = this;
    const { you } = this.world.state;
    if (this.way !== 'eyes') this.outside();
    else if (you.aboard) {
      const m = this.middle();
      const at = apply(m.elements, [SEAT.x, SEAT.y, SEAT.z]);
      camera.position.set(...at);
      camera.quaternion.setFromRotationMatrix(m)
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(you.pitch, you.turn, 0, 'YXZ')));
    } else {
      camera.position.set(you.x, this.seen + EYE, you.z);
      camera.quaternion.setFromEuler(new THREE.Euler(you.pitch, you.turn, 0, 'YXZ'));
    }
    camera.fov = (Math.atan(Math.tan((FIELD * Math.PI) / 360) / this.zoom) * 360) / Math.PI;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return camera;
  }

  /** From beside the train, or from above it, always clear of the ground. */
  private outside(): void {
    const p = this.world.senses().rail(ENGINE + COACH);
    const far = (this.way === 'beside' ? 9 : 24) / this.zoom ** 0.3;
    const high = this.way === 'beside' ? this.round.high : Math.max(this.round.high, 0.45);
    const turn = p.turn + this.round.turn;
    const flat = Math.cos(high) * far;
    const [x, z] = [p.x - Math.sin(turn) * flat, p.z - Math.cos(turn) * flat];
    const y = Math.max(p.y + 0.6 + Math.sin(high) * far, this.world.land.at(x, z) + 0.5, 0.5);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(p.x, p.y + 0.7, p.z);
  }
}
