import { ISLES } from '../isles/here.js';
import { hull, sail, sailboat, steamer, rowboat, oar, pull, rock } from '../craft.js';
import { boatLights } from '../bulbs.js';
import { Solid, M, BOX, CYL, CONE, BALL } from '../solid.js';
import * as THREE from 'three';
import { Steam } from '../lib/steam.js';
import { PLACE_NAMES } from './buildings.js';
import { group } from './make.js';
// Every kind of boat, rocking as it does on the water.
const TOOLS = { hull, sail, Solid, M, BOX, CYL, CONE, BALL, THREE };
const spots = { ring: () => null, oval: () => null };
// every sailing boat of every place, by name: the colours are its own
const sails = Object.values(ISLES).flatMap((I) => (I.boats?.fleet(spots) || [])
  .filter((f) => f.kind === 'sail').map((f) => ({ look: f.look, label: `${f.name}, ${PLACE_NAMES[I.id]}` })));
const kinds = Object.values(ISLES).flatMap((I) => Object.entries(I.boats?.kinds || {}).map(([id, kind]) => {
  const fleet = I.boats.fleet(spots).filter((f) => f.kind === id);
  return { id, kind, place: PLACE_NAMES[I.id], fleet };
}));
const afloat = (boat, big) => (t) => rock(boat, t, 0, big);

export const boats = [
  { id: 'boat-steamer', name: 'Paddle steamer', ground: false,
    acts: [['', 'Steam along'], ['stand', 'Lie still']], make() {
    let speed = 0.95;
    const boat = steamer(), steam = new Steam(), object = group(boat, steam.mesh), move = afloat(boat, true);
    boat.add(boatLights('steamer'));
    steam.mesh.userData.air = true;
    let due = 0;
    return { object, act(id) { speed = id ? 0 : 0.95; }, update(t, dt) {
      move(t);
      due -= dt;
      if (due <= 0 && dt > 0) {
        due = 0.24;
        steam.puff(boat.userData.funnel.clone(), false, -speed);
      }
      steam.update(dt);
    } };
  } },
  { id: 'boat-sail', name: 'Sailing boat', ground: false, looks: sails.map((s) => s.label), make(k) {
    const boat = sailboat(...sails[k].look);
    boat.add(boatLights('sail'));
    return { object: group(boat), update: afloat(boat, false) };
  } },
  { id: 'boat-row', name: 'Rowing boat', ground: false, looks: ['Red', 'Blue', 'Green', 'Yellow'],
    acts: [['', 'Row'], ['rest', 'Rest its oars']], make(k) {
      const boat = rowboat(['#b5483c', '#4f7391', '#4f7d52', '#c9923a'][k], true), oars = [-1, 1].map(oar);
      const move = afloat(boat, true);
      let rowing = true;
      boat.add(...oars);
      return {
        object: group(boat),
        act(id) { rowing = !id; },
        update(t) { move(t); pull(oars, rowing ? t * 2.2 : undefined); },
      };
    } },
  ...kinds.map(({ id, kind, place, fleet }) => ({
    id: `boat-${id}`, name: kind.name, shelf: place, ground: false, looks: fleet.map((f) => f.name),
    make(k) {
      const boat = kind.make(TOOLS, ...fleet[k].look);
      return { object: group(boat), update: afloat(boat, true) };
    },
  })),
];
