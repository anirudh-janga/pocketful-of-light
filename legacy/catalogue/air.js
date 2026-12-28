import * as THREE from 'three';
import { ISLES } from '../isles/here.js';
import { Solid, M, CYL } from '../solid.js';
import { dots, hang, WARM, GAY, PAPER } from '../bulbs.js';
import { chimneySmoke } from '../lib/yard.js';
import { Steam } from '../lib/steam.js';
import { drift } from '../lib/weather.js';
import { PLACE_NAMES } from './buildings.js';
import { group } from './make.js';
// Lights after dark, and what moves in the air.
const STRINGS = [
  { name: 'Warm', cols: WARM }, { name: 'Many colours', cols: GAY },
  { name: 'Paper lanterns', cols: PAPER, size: 0.055, step: 0.5 },
];
export const lights = [
  { id: 'string-lights', name: 'String of lights', hour: 21, looks: STRINGS.map((s) => s.name), make(look) {
    const S = new Solid(1000), bulbs = [], top = 1.55, { name, ...how } = STRINGS[look];
    for (const x of [-2, 2]) S.put(CYL, '#7a5338', M(x, top / 2, 0, 0, 0.032, top, 0.032));
    hang(S, bulbs, [-2, top, 0], [2, top, 0], how);
    return { object: group(S.mesh(), dots(bulbs)), size: [4.2, top, 0.4], name };
  } },
];
const WEATHERS = Object.values(ISLES).filter((I) => I.weather);
const FALLING = { snowbell: 'Falling snow', coppermill: 'Falling leaves' };
const UP = [0.6, -0.55]; // pale things are seen best against the blue above
export const air = [
  { id: 'chimney-smoke', name: 'Chimney smoke', ground: false, from: UP, make() {
    const smoke = chimneySmoke([{ x: 0, y: 0, z: 0 }]);
    return { object: group(smoke.mesh), size: [2.4, 2.8, 1.2], middle: [0.7, 1.3, 0.3], update: smoke.update };
  } },
  { id: 'engine-steam', name: "An engine's steam", ground: false, from: UP, make() {
    const steam = new Steam();
    let due = 0;
    return { object: group(steam.mesh), size: [9, 5, 2], middle: [-4, 2, 0.5], update(t, dt) {
      due -= dt;
      if (due <= 0 && dt > 0) {
        due = 0.13;
        steam.puff(new THREE.Vector3(), true, -1.6);
      }
      steam.update(dt);
    } };
  } },
  ...WEATHERS.map((I) => ({
    id: `weather-${I.id}`, name: FALLING[I.id] || 'Weather', shelf: PLACE_NAMES[I.id], ground: false, from: UP, make() {
      // the same flakes as in the game, in a smaller box
      const object = group();
      drift(object, { ...I.weather, n: 500, box: 9 });
      return { object, size: [4, 3, 4], middle: [0, 0, 0] };
    },
  })),
];
