import { trains, carriages, rooms } from './trains.js';
import { railway } from './railway.js';
import { landmarks, buildings } from './buildings.js';
import { yard, shore } from './yard.js';
import { boats } from './boats.js';
import { animals, insects } from './animals.js';
import { trees, flowers, grass } from './plants.js';
import { lights, air } from './air.js';
// Everything the game draws, one thing at a time, in groups.
//
// An entry is { id, name, make } and, where it helps:
//   shelf   a heading inside its group: the train or the place it belongs to
//   looks   the names of its different looks; make() is told which, counting from 0
//   acts    what it can do: [id, name] each, '' for what it does by itself
//   hour    the hour it is best seen at, if not by day
//   ground  false for things that fly or float, which throw no shadow under them
//   from    [turn, height] the side to look from first
//   inside  true to begin in the middle of it, looking out
// make(look) gives { object, update(t, dt), act(id), eye, size }. `size` is only for things
// whose size cannot be measured, because they are drawn by the graphics chip.
export const GROUPS = [
  { id: 'trains', name: 'Whole trains', entries: trains },
  { id: 'carriages', name: 'Engines and carriages', entries: carriages },
  { id: 'rooms', name: 'Inside the trains', entries: rooms },
  { id: 'railway', name: 'Railway', entries: railway },
  { id: 'landmarks', name: 'Landmarks', entries: landmarks },
  { id: 'buildings', name: 'Homes and buildings', entries: buildings },
  { id: 'yard', name: 'Round the houses', entries: yard },
  { id: 'boats', name: 'Boats', entries: boats },
  { id: 'shore', name: 'By the water', entries: shore },
  { id: 'animals', name: 'Animals', entries: animals },
  { id: 'insects', name: 'Butterflies, bees and fireflies', entries: insects },
  { id: 'trees', name: 'Trees and bushes', entries: trees },
  { id: 'flowers', name: 'Flowers', entries: flowers },
  { id: 'grass', name: 'Grass', entries: grass },
  { id: 'lights', name: 'Lights', entries: lights },
  { id: 'air', name: 'Smoke, steam and weather', entries: air },
];
export const ENTRIES = GROUPS.flatMap((g) => g.entries.map((e) => ({ ...e, group: g.name })));
