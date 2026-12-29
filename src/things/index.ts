import { Registry } from '../core/registry.ts';
import { duck, fox } from './animals.ts';
import { barn, stalled } from './barn.ts';
import { bridge, footbridge } from './bridges.ts';
import { chapel } from './chapel.ts';
import { cow } from './cow.ts';
import { farmhouse } from './farmhouse.ts';
import { boulder, flowers } from './ground.ts';
import { hare } from './hare.ts';
import { lamp } from './lamp.ts';
import { princess } from './princess.ts';
import { platform, station } from './station.ts';
import { track } from './track.ts';
import { coach, engine } from './train.ts';
import { birch, larch, maple, spruce } from './trees.ts';
// Everything drawn so far. The order matters: within one step of the building, whoever
// comes first chooses its ground first.
export const things = (): Registry => new Registry().add(
  track, bridge, platform, engine, princess, coach,
  station, chapel, footbridge, farmhouse, barn, lamp,
  maple, birch, larch, spruce, boulder, flowers,
  cow, stalled, fox, duck, hare,
);
