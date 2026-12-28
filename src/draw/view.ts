import * as THREE from 'three';
import { coverOf } from '../map/colours.ts';
import type { Store } from '../detail/store.ts';
import type { World } from '../world/world.ts';
import { Crowd } from './crowd.ts';
import { groundMesh, landPictures, mountainMesh } from './ground.ts';
import type { LandPictures } from './ground.ts';
import { Meadow } from './grass.ts';
import { light } from './light.ts';
import { Mirror } from './mirror.ts';
import { Painter } from './painter.ts';
import { Sky } from './sky.ts';
import { waterOf } from './water.ts';
// Draws the world. It reads the world and never changes it.
export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly sky: Sky;
  readonly crowd: Crowd;
  readonly painter: Painter;
  readonly meadow: Meadow;
  readonly mirror: Mirror;
  private readonly world: World;
  private ground: THREE.Group;
  private pictures: LandPictures;
  /** which season is on the ground now; it slides towards the one that was asked for */
  private season: number;

  constructor(canvas: HTMLCanvasElement, world: World, store: Store) {
    this.world = world;
    this.season = world.state.season;
    this.renderer = plainRenderer(canvas);
    this.sky = new Sky(this.scene);
    this.painter = new Painter(this.renderer);
    const cover = coverOf(world.land);
    this.pictures = landPictures(world.land, cover);
    this.ground = groundMesh(world.land, cover, this.pictures);
    const water = waterOf(world.land, this.pictures);
    this.crowd = new Crowd(store);
    this.meadow = new Meadow(this.scene, world.land, this.pictures);
    this.mirror = new Mirror(this.renderer, water.box);
    this.scene.add(this.ground, mountainMesh(world.land), water.group, this.crowd.group);
  }

  /** After something was let in that levels the ground it stands on. */
  relay(): void {
    const cover = coverOf(this.world.land);
    const next = landPictures(this.world.land, cover);
    for (const k of ['tH', 'tCol', 'tMap'] as const) {
      this.pictures[k].value.dispose();
      this.pictures[k].value = next[k].value;
    }
    this.scene.remove(this.ground);
    this.ground.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.ground = groundMesh(this.world.land, cover, this.pictures);
    this.scene.add(this.ground);
  }

  /** Slides the year on by the shorter way round. */
  private turnYear(dt: number): void {
    const goal = this.world.state.season;
    const way = ((((goal - this.season) % 4) + 6) % 4) - 2;
    this.season = (this.season + Math.sign(way) * Math.min(Math.abs(way), dt * 0.6) + 4) % 4;
    setSeason(this.season);
  }

  draw(cam: THREE.PerspectiveCamera, dt: number, size: { w: number; h: number }): void {
    this.prepare(cam, dt, size.h);
    this.painter.render(this.scene, cam, { ...size, lamp: this.sky.now.lamp });
  }

  /** All that has to be ready before a picture is drawn. */
  prepare(cam: THREE.PerspectiveCamera, dt: number, high: number): void {
    const { state, beings } = this.world;
    light.uTime.value = state.time;
    this.turnYear(dt);
    this.sky.set(state.hour, this.season);
    this.sky.follow(cam.position);
    this.crowd.draw(drawn(beings), cam, high, dt);
    this.meadow.update(cam);
    this.mirror.update(this.scene, cam);
  }
}

function* drawn(beings: World['beings']): Generator<{ thing: World['beings'][0]['thing']; look: number; seed: number;
  at: World['beings'][0]['at']; pose: World['beings'][0]['pose'] }> {
  for (const b of beings) {
    if (b.thing.pose && !b.pose) b.pose = restPose(b);
    yield { thing: b.thing, look: b.placement.look, seed: b.placement.seed, at: b.at, pose: b.pose };
  }
}
/** How a sleeping animal is held: as it would be on waking. */
function restPose(b: World['beings'][0]): World['beings'][0]['pose'] {
  const p = b.placement;
  const senses = { time: 0, hour: 12, visitor: null, act: '', ground: () => 0, dry: () => true, rail: () => ({ x: 0, y: 0, z: 0, turn: 0,
    climb: 0, gone: 0, speed: 0 }) };
  return b.thing.pose!(b.thing.start?.(p.seed, p.at, p.index), senses);
}

export function setSeason(season: number): void {
  const near = (k: number): number => Math.max(0, 1 - Math.min(Math.abs(season - k), 4 - Math.abs(season - k)));
  light.uSpring.value = near(0);
  light.uAutumn.value = near(2);
  light.uSnow.value = near(3);
}

export function plainRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.setPixelRatio(1);
  return r;
}
