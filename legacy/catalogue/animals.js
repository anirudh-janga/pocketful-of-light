import * as THREE from 'three';
import { ISLES } from '../isles/here.js';
import { COMMON } from '../fauna.js';
import { makeLives, butterflies, eagle, can, ACTS, TRAIN } from '../lives.js';
import { dots } from '../bulbs.js';
import { bees } from '../lib/bees.js';
import { C, dice } from '../util.js';
import { PLACE_NAMES } from './buildings.js';
import { group } from './make.js';
// Every animal, living as it does in the game: with its family, or one at a time
// and held in the middle so that you can look at it closely.
const flat = () => 0;
const HOME = { x: 0, y: 0, z: 0, ry: 0 };
const FLIES = ['eagle', 'butterfly', 'firefly'];
const WET = ['duck', 'swan'];

function family(kind, place, seed) {
  const { rnd, rr } = dice(808), kids = [];
  const herd = (h, list) => { kids.push(...list); return { h, kids: list, k: 0, at: null }; };
  const lives = makeLives({ herd, ground: flat, own: place?.animals, rnd, rr });
  lives[kind]({ kind, x: 0, y: 0, z: 0, R: 1.4, seed, h: HOME });
  return kids;
}
// the choices to offer for these kinds of animal: a bit of everything first, as in the game
const choices = (kinds, place) => {
  const all = [...new Set(kinds.flatMap(can))], own = place?.animals[kinds[0]]?.feeds; // not everybody grazes
  const named = (id) => (id === 'graze' && own) || ACTS[id];
  const list = all.map((id) => [id, named(id)]);
  if (all.includes('fly')) return [['', list[0][1]], ...list.slice(1)]; // it does nothing else until a train comes
  return all.length > 1 ? [['', 'A bit of everything'], ...list] : undefined;
};
// how much room they need while they go about: the space they fill in half a minute
function room(kids, alone) {
  const box = new THREE.Box3(), one = new THREE.Box3(), nobody = { h: HOME, k: 0, at: null };
  for (let t = 0; t < 30; t += 0.4) {
    for (const a of kids) {
      a.f(t, 0.4, nobody);
      if (alone) a.o.position.setX(0).setZ(0);
      box.union(one.setFromObject(a.o));
    }
  }
  return { size: box.getSize(new THREE.Vector3()).toArray(), middle: box.getCenter(new THREE.Vector3()).toArray() };
}
// a bird goes up out of its place, so there is more to see
const SKY = { size: [1, 3.8, 1], middle: [0, 1.9, 0] }, WIDE_SKY = { size: [5.5, 4.4, 5.5], middle: [0, 2.3, 0] };
// `alone` holds an animal over one spot, so that you can stay close to it
function show(kids, alone, place) {
  const g = { h: HOME, k: 0, at: new THREE.Vector3(), act: '' };
  const nest = room(kids, alone), flies = kids[0].kind === 'bird'; // up and away, if a train came
  let around = 0;
  return {
    object: group(...kids.map((a) => a.o)),
    body: alone ? new THREE.Box3().setFromObject(kids[0].o).getSize(new THREE.Vector3()) : null,
    ...nest,
    acts: choices(kids.map((a) => a.kind), place),
    act(id) {
      const landed = g.act === 'fly' && id !== 'fly';
      g.act = id;
      if (id === 'fly') return alone ? SKY : WIDE_SKY;
      return landed ? nest : null;
    },
    update(t, dt) {
      const passing = !g.act && !flies && t % 12 > 7; // now and then one goes by
      const near = passing || TRAIN.includes(g.act) ? 1 : 0;
      around += dt * 0.5;
      g.k += (near - g.k) * (1 - Math.exp(-dt * 3));
      g.at.set(Math.sin(around) * 9, 0, 6); // the train you cannot see goes to and fro
      for (const a of kids) {
        a.f(t, dt, g);
        if (alone) a.o.position.setX(0).setZ(0);
      }
    },
  };
}
// the smallest of the family, if any is clearly smaller than the first
function smallest(kids) {
  const least = kids.reduce((a, b) => (b.o.scale.x < a.o.scale.x ? b : a));
  return least.o.scale.x < kids[0].o.scale.x * 0.8 ? least : null;
}
function living(kind, name, place) {
  const wet = WET.includes(kind) || !!place?.animals[kind].wet, all = family(kind, place, 0.7);
  const alone = (choose, seed = 0.7) => show([choose(family(kind, place, seed))], true, place);
  const together = (seed) => show(family(kind, place, seed), false, place), first = (kids) => kids[0];
  const looks = [['On its own', () => alone(first)]];
  if (smallest(all)) looks.push(['The smallest', () => alone(smallest)]);
  if (all.length > 1) {
    looks.push(['Together', () => together(0.7)]);
    looks.push(['Another group', () => together(0.2)]);
  } else looks.push(['Another one', () => alone(first, 0.2)]);
  return {
    id: `animal-${kind}`, name, shelf: place ? PLACE_NAMES[place.id] : 'All over the island', from: [0.7, 0.2],
    ground: !wet, looks: looks.map(([label]) => label), acts: choices(all.map((a) => a.kind), place),
    make: (look) => looks[look][1](),
  };
}
export const animals = [
  // a fawn, a lamb and chicks are shown with their parents
  ...Object.keys(COMMON).filter((k) => !FLIES.includes(k) && !['lamb', 'fawn'].includes(k))
    .map((k) => living(k, COMMON[k])),
  { id: 'animal-eagle', name: COMMON.eagle, shelf: 'All over the island', ground: false, from: [0.7, 0.55],
    acts: choices(['eagle']), make: () => {
      const made = show([eagle({ x: 0, y: 0, z: 0, R: 6 })], true), { update } = made;
      return { ...made, size: [3.4, 1, 3.4], middle: [0, 0, 0], update(t, dt) {
        update(t, dt);
        made.object.children[0].position.y = 0;
      } };
    } },
  ...Object.values(ISLES).flatMap((I) => Object.entries(I.animals || {}).map(([k, a]) => living(k, a.name, I))),
];

export const insects = [
  { id: 'butterfly', name: COMMON.butterfly, looks: ['Yellow', 'White', 'Blue', 'Orange', 'Two together'], ground: false,
    from: [0.7, 0.6], make(look) {
      const pair = butterflies({ x: 0, z: 0, R: 0.35 }, look === 4 ? 1 : look >> 1, flat);
      const list = look === 4 ? pair : [pair[look & 1]];
      return {
        object: group(...list.map((a) => a.o)),
        size: look === 4 ? [1, 0.6, 1] : [0.16, 0.08, 0.16],
        middle: look === 4 ? [0, 0.5, 0] : undefined,
        update(t) {
          for (const a of list) {
            a.f(t);
            a.o.visible = true; // here even after dark, when wild ones sleep
            if (look < 4) a.o.position.set(0, 0, 0);
            if (look < 4) a.o.rotation.y = 0;
          }
        },
      };
    } },
  { id: 'bees', name: 'Bees', ground: false, hour: 11, make() {
    const object = group();
    return { object, size: [1.6, 0.6, 1.6], middle: [0, 0.5, 0], update: bees(object, [new THREE.Vector3()], 5) };
  } },
  { id: 'fireflies', name: COMMON.firefly, hour: 22, ground: false, make() {
    const { rnd } = dice(91), list = [], colours = ['#ffe45a', '#f2ee62', '#cdf06a'].map(C);
    for (let k = 0; k < 46; k++) {
      const a = rnd() * 6.3, far = Math.sqrt(rnd()) * 2.6, c = colours[k % 3];
      list.push(Math.cos(a) * far, 0.42 + rnd() * rnd() * 1.1, Math.sin(a) * far, 0.022, c.r, c.g, c.b, rnd() * 20);
    }
    return { object: group(dots(list, true)), size: [6, 1.6, 6], middle: [0, 0.8, 0] };
  } },
];
