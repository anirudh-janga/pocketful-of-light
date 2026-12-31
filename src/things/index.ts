import { Registry } from '../core/registry.ts';
import { fox } from './fox.ts';
import { barn, stalled } from './barn.ts';
import { bench } from './bench.ts';
import { bridge, footbridge } from './bridges.ts';
import { chapel } from './chapel.ts';
import { clock } from './clock.ts';
import { cow } from './cow.ts';
import { duck, duckling } from './duck.ts';
import { burrow, rabbit } from './rabbit.ts';
import { farmhouse } from './farmhouse.ts';
import { wild } from './flowers.ts';
import { boulder, flowers } from './ground.ts';
import { garden } from './garden.ts';
import { gardenBed } from './garden-beds.ts';
import { halt } from './halt.ts';
import { hare } from './hare.ts';
import { lamp } from './lamp.ts';
import { nestBox } from './nest-box.ts';
import { lamb, sheep } from './sheep.ts';
import { mapBoard } from './map-board.ts';
import { platform, station } from './station.ts';
import { track } from './track.ts';
import { coach, engine } from './train.ts';
import { birch, larch, maple, spruce } from './trees.ts';
import { weatherHouse } from './weather-house.ts';
// Everything drawn so far. The order matters: within one step of the building, whoever
// comes first chooses its ground first.
export const things = (): Registry => new Registry().add(
  track, bridge, platform, engine, coach,
  station, halt, clock, weatherHouse, nestBox, mapBoard, chapel, footbridge, farmhouse, barn, lamp, bench, garden, gardenBed,
  maple, birch, larch, spruce, boulder, ...wild, flowers,
  cow, stalled, sheep, lamb, fox, duck, duckling, rabbit, burrow, hare,
);
