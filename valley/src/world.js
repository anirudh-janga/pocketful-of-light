import * as THREE from 'three';
import { light } from './light.js';
import { buildGround, buildMountains } from './ground.js';
import { buildWater } from './water.js';
import { buildSky, TIMES } from './sky.js';
import { Meadow } from './grass.js';
import { buildTrees } from './trees.js';
import { Flowers } from './flowers.js';
import { buildHomes } from './homes.js';
import { buildTrack } from './track.js';
import { buildTrains } from './trains.js';
export function buildWorld() {
  const scene = new THREE.Scene(), ground = buildGround(), sky = buildSky(scene), water = buildWater(ground.tex), meadow = new Meadow(scene, ground.tex), track = buildTrack(), trains = buildTrains(scene), trees = buildTrees(scene), flowers = new Flowers(scene), homes = buildHomes(scene); scene.add(ground.group, buildMountains(), water.group, track); sky.set(TIMES.Day);
  return { scene, homes, trees, flowers, sky, water, meadow, track, trains, t: 0, update(dt) { this.t += dt; light.uTime.value = this.t; trains.update(dt); homes.update(this.t); }, view(cam, focus) { sky.follow(focus); meadow.update(cam); trees.update(cam); flowers.density = meadow.density; flowers.update(cam); } };
}
