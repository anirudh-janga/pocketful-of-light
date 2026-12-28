import * as THREE from 'three';
import { ISLES } from '../isles/here.js';
import { KINDS, SIZE } from '../woods.js';
import { grow, stand, treeMats } from '../trees.js';
import { FLOWERS, shapes, bed, petalMats } from '../blooms.js';
import { Meadow } from '../grass.js';
import { light } from '../light.js';
import { greens, meadowCol } from '../ground.js';
import { X0, Z0, NX, NZ, DX, DZ } from '../land.js';
import { C, dice, noise, ss } from '../util.js';
import { PLACE_NAMES } from './buildings.js';
import { group } from './make.js';
// Trees, flowers and a patch of meadow, all moving in the game's own wind.
const TREE_NAMES = {
  spruce: 'Spruce', larch: 'Larch', pine: 'Pine', birch: 'Birch', oak: 'Oak', beech: 'Beech', willow: 'Willow',
  poplar: 'Poplar', maple: 'Maple', rowan: 'Rowan', cherry: 'Cherry in blossom', apple: 'Apple tree',
  hazel: 'Hazel bush', tea: 'Tea bush', cypress: 'Cypress', palm: 'Palm', bamboo: 'Bamboo',
};
// places that recolour their trees, and what to call that
const SEASONS = Object.values(ISLES).filter((I) => I.leaf).map((I) => [PLACE_NAMES[I.id], I.leaf]);
// what the wind and you can do to them
const STIRRED = [['', 'In the breeze'], ['walk', 'Somebody walks through']];
// your steps, going to and fro as far as `reach`, in the way walk.js leaves them
function walker(reach) {
  const feet = light.uFeet.value, last = [];
  let walking = false, way = 0;
  return {
    act(id) {
      walking = id === 'walk';
      last.length = 0;
      for (const f of feet) f.z = 0;
    },
    update(t, dt) {
      if (!walking) return;
      way += dt * 0.45;
      const x = Math.sin(way) * reach, z = Math.sin(way * 1.7) * reach * 0.25;
      if (!last.length || Math.hypot(last[0][0] - x, last[0][1] - z) > 0.35) last.unshift([x, z]);
      last.length = Math.min(last.length, feet.length - 1);
      feet[0].set(x, z, 1, 0.55);
      last.forEach((p, k) => feet[k + 1].set(p[0], p[1], Math.max(0, 0.8 - k * 0.17), 0.45));
    },
  };
}
let bark, petals;
function plantTree(kind, look) {
  bark ||= treeMats();
  const season = SEASONS[look - 2], shape = season ? 0 : look, [low, high] = SIZE[kind], tall = (low + high) / 2;
  const tree = stand(grow(kind, shape, 0, season?.[1]), bark, 1);
  tree.setMatrixAt(0, new THREE.Matrix4().makeScale(tall, tall, tall));
  return { object: group(tree) };
}
export const trees = KINDS.map((kind) => ({
  id: `tree-${kind}`, name: TREE_NAMES[kind], from: [0.6, 0.1],
  looks: ['1', '2', ...SEASONS.map(([name]) => `In ${name}`)], make: (look) => plantTree(kind, look),
}));

// flowers of one kind, each at [x, z, size, turn], coloured by turns
function plantFlowers(flower, tints, spots) {
  petals ||= petalMats();
  const b = bed(shapes(flower)[0], petals[0], spots.length);
  spots.forEach(([x, z, size, turn], i) => {
    const c = C(tints[i % tints.length]);
    b.buf.array.set([x, 0, z, size, c.r, c.g, c.b, turn], i * 8);
  });
  b.g.instanceCount = spots.length;
  return b.m;
}
const ONE = [[0, 0, 1, 0.4]];
const BUNCH = [[0, 0, 1, 0.4], [0.2, 0.08, 0.9, 2], [-0.17, 0.12, 1.05, 4], [0.05, -0.2, 0.95, 5.1], [-0.12, -0.16, 0.85, 1.2]];
export const flowers = FLOWERS.map((f) => ({
  id: `flower-${f.id}`, name: f.name, from: [0.4, 0.35], acts: STIRRED, looks: ['One', 'A bunch, in all its colours'],
  make: (look) => {
    const wide = look ? 0.6 : 0.25;
    return { object: group(plantFlowers(f, f.tint, look ? BUNCH : ONE)), size: [wide, f.far[0] * 1.15, wide], exact: true, ...walker(1) };
  },
}));

// A round patch of ground, given to the meadow as if it were a whole island.
const PATCH = 3.4;
const wavy = (x, z) => Math.hypot(x, z) + (noise(x * 0.9 + 9, z * 0.9) - 0.5) * 0.9;
function patch(place) {
  const n = (NX + 1) * (NZ + 1), colour = new Uint8Array(n * 4), map = new Uint8Array(n * 4), c = new THREE.Color();
  const hues = greens(place);
  for (let j = 0; j <= NZ; j++) {
    for (let i = 0; i <= NX; i++) {
      const x = X0 + i * DX, z = Z0 + j * DZ;
      if (Math.abs(x) > PATCH * 2 || Math.abs(z) > PATCH * 2) continue;
      const k = (j * (NX + 1) + i) * 4;
      meadowCol(x, z, c, hues).convertLinearToSRGB();
      colour.set([c.r * 255, c.g * 255, c.b * 255, 255], k);
      map.set([255, 255, 255, 255 * ss(PATCH, PATCH - 0.7, wavy(x, z))], k);
    }
  }
  const texture = (data, format, type, filter) => {
    const t = new THREE.DataTexture(data, NX + 1, NZ + 1, format, type);
    t.minFilter = t.magFilter = filter;
    t.needsUpdate = true;
    return { value: t };
  };
  const tex = {
    tH: texture(new Float32Array(n), THREE.RedFormat, THREE.FloatType, THREE.NearestFilter),
    tCol: texture(colour, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.LinearFilter),
    tMap: texture(map, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.LinearFilter),
  };
  tex.tCol.value.colorSpace = THREE.SRGBColorSpace;
  return { tex, soil: meadowCol(0, 0, c, hues).multiplyScalar(0.42).clone() };
}
function meadow(place, withFlowers) {
  const { tex, soil } = patch(place), object = group();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(PATCH - 0.3, 48), new THREE.MeshLambertMaterial({ color: soil }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  object.add(ground);
  const grass = new Meadow(object, tex, () => 0);
  if (withFlowers) {
    const { rnd } = dice(23), grown = place.flowers?.meadow || ['daisy', 'buttercup', 'poppy', 'cornflower', 'clover', 'cowslip'];
    for (const id of new Set(grown)) {
      const spots = [];
      while (spots.length < 14) {
        const x = (rnd() - 0.5) * 2 * PATCH, z = (rnd() - 0.5) * 2 * PATCH;
        if (Math.hypot(x, z) < PATCH - 0.7) spots.push([x, z, 0.82 + rnd() * 0.5, rnd() * 6.3]);
      }
      const flower = FLOWERS.find((f) => f.id === id);
      object.add(plantFlowers(flower, flower.tint, spots));
    }
  }
  const forget = () => Object.values(tex).forEach((t) => t.value.dispose());
  return { object, size: [PATCH * 1.25, 0.6, PATCH * 1.25], view: (cam) => grass.update(cam), forget, ...walker(PATCH * 0.5) };
}
const GRASSY = Object.values(ISLES).filter((I) => I.flowers !== false);
const patches = (withFlowers) => ({
  from: [0.5, 0.28], ground: false, acts: STIRRED, looks: GRASSY.map((I) => PLACE_NAMES[I.id]),
  make: (look) => meadow(GRASSY[look], withFlowers),
});
export const grass = [
  { id: 'grass', name: 'Patch of grass', ...patches(false) },
  { id: 'meadow', name: 'Meadow with wild flowers', ...patches(true) },
];
