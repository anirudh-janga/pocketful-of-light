import { ISLES } from '../isles/here.js';
import { PLACES9 } from '../places.js';
import { smokes, ivy } from '../chalet.js';
import { ivyLeaves, chimneySmoke } from '../lib/yard.js';
import { again, rr } from '../lib/house.js';
import { group, solid, numbered } from './make.js';
// Homes, stations and landmarks. A place's own drawings are used as they are, with
// nothing round them. Many are drawn a little differently each time, so some are
// shown in several looks.
const LOOKS = 4;
function raise(draw, look, moving) {
  smokes.length = ivy.length = 0;
  again(29 + look * 1013); // the same look every time you come back to it
  const home = { x: 0, y: -0.02, z: 0, ry: 0, r: 2 }; // a House is built 2 cm up, for uneven ground
  const object = group(solid((S) => draw(S, home, look)));
  const smoke = smokes.length ? chimneySmoke([...smokes]) : null;
  if (smoke) {
    smoke.mesh.userData.air = true;
    object.add(smoke.mesh);
  }
  for (const leaves of ivyLeaves(ivy, rr)) object.add(leaves);
  const move = moving?.(object);
  return { object, update(t) { smoke?.update(t); move?.(t); } };
}
export const PLACE_NAMES = Object.fromEntries(PLACES9.map((p) => [p.id, p.name]));

const building = (I, type, id) => ({
  id: `${id}-${I.id}-${type}`, name: I.buildings[type].name, shelf: PLACE_NAMES[I.id], looks: numbered(LOOKS), from: [0.6, 0.22],
  make: (look) => raise(I.buildings[type].draw, look),
});
const piece = (I, id) => {
  const p = I.pieces[id];
  return {
    id: `piece-${I.id}-${id}`, name: p.name, shelf: PLACE_NAMES[I.id], looks: p.looks, hour: p.hour, from: [0.6, 0.22],
    make: (look) => raise(p.draw, look, p.moving),
  };
};
const each = (f) => Object.values(ISLES).flatMap(f);
const pieces = (I, want) => Object.keys(I.pieces || {}).filter((id) => !!I.pieces[id].landmark === want);

// what each place is known for: its landmark pieces, and buildings it names as landmarks
export const landmarks = each((I) => [
  ...pieces(I, true).map((id) => piece(I, id)),
  ...(I.landmarks || []).map((type) => building(I, type, 'landmark')),
]);
export const buildings = each((I) => Object.keys(I.buildings)
  .filter((type) => !I.landmarks?.includes(type)).map((type) => building(I, type, 'home')));
// the smaller things only one place has
export const own = each((I) => pieces(I, false).map((id) => piece(I, id)));
