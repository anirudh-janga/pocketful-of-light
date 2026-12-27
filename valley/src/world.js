import * as THREE from 'three';
import { light } from './light.js';
import { buildGround, buildMountains } from './ground.js';
import { buildWater } from './water.js';
import { buildSky } from './sky.js';
import { Meadow } from './grass.js';
import { buildTrees } from './trees.js';
import { Flowers } from './flowers.js';
import { buildHomes } from './homes.js';
import { buildBoats } from './boats.js';
import { buildLights } from './lights.js';
import { buildFauna } from './fauna.js';
import { Mirror, reflects } from './mirror.js';
import { buildTrack } from './track.js';
import { buildTrains } from './trains.js';
export function buildWorld(renderer) {
  const scene = new THREE.Scene(), ground = buildGround(), sky = buildSky(scene), water = buildWater(ground.tex), meadow = new Meadow(scene, ground.tex), track = buildTrack(), trains = buildTrains(scene), trees = buildTrees(scene), flowers = new Flowers(scene), homes = buildHomes(scene), boats = buildBoats(scene), lights = buildLights(scene, boats), fauna = buildFauna(scene, trains), eye = new THREE.Vector3(); const hills = buildMountains(); scene.add(ground.group, hills, water.group, track); reflects(ground.group, hills, track, homes.mesh, lights.wires, ...boats.models, ...boats.rows, ...trees.meshes, ...trains.list.flatMap((t) => t.cars.map((v) => v.group))); const mirror = new Mirror(renderer, scene, water.lake); sky.set(11);
  return { scene, lights, fauna, boats, mirror, homes, trees, flowers, sky, water, meadow, track, trains, t: 0, hour: 11, passing: true, DAY: 720, update(dt) { if (this.passing) this.hour = (this.hour + (dt * 24) / this.DAY) % 24; sky.set(this.hour); this.t += dt; light.uTime.value = this.t; trains.update(dt); homes.update(this.t); boats.update(this.t); fauna.update(this.t, dt, eye); }, view(cam, focus) { eye.copy(cam.position); sky.follow(focus); meadow.update(cam); trees.update(cam); flowers.density = meadow.density; flowers.update(cam); mirror.update(cam, this.lazy || 1); } };
}
