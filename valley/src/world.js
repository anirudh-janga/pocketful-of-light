import * as THREE from 'three';
import { light } from './light.js';
import { buildGround, buildMountains } from './ground.js';
import { buildWater } from './water.js';
import { buildSky, TIMES } from './sky.js';
import { Meadow } from './grass.js';
export function buildWorld() {
  const scene = new THREE.Scene(), ground = buildGround(), sky = buildSky(scene), water = buildWater(ground.tex), meadow = new Meadow(scene, ground.tex); scene.add(ground.group, buildMountains(), water.group); sky.set(TIMES.Day);
  return { scene, sky, water, meadow, update(dt, t) { light.uTime.value = t; }, view(cam, focus) { sky.follow(focus); meadow.update(cam); } };
}
