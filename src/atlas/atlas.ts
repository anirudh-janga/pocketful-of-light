import { TAU } from '../lib/numbers.ts';
import { along } from '../map/railway.ts';
import { ahead, chosen } from '../world/journey.ts';
import type { Being, World } from '../world/world.ts';
import { chartOf, toDot, WIDE } from './chart.ts';
import type { Chart } from './chart.ts';
import { INK } from './inks.ts';
import { ARROWS, press, STAMPS, widthOf, write } from './stamps.ts';
// What is on the map: the land, all that stands on it, and whoever is out and about just now.
const APART = 5; // dots between one tree and the next. A real wood would be all trees and no map
const PLATFORM = 6; // units from where the engine stops to the middle of the platform
const OVER = 13; // dots from a stop up to its name
const HERD = 6; // and between two of the same animal, so that a herd is not a blot

const STANDS: Readonly<Record<string, keyof typeof STAMPS>> = { farmhouse: 'house', barn: 'barn', station: 'station' };
const MOVES: Readonly<Record<string, keyof typeof STAMPS>> = { cow: 'cow', duck: 'duck' };

export class Atlas {
  private readonly world: World;
  private readonly still: Chart;

  constructor(world: World) {
    this.world = world;
    this.still = chartOf(world.land);
    this.plant();
    this.build();
  }
  /** Where something in the world is on the map. */
  dot(x: number, z: number): [number, number] {
    const { wide } = this.world.land.map;
    return [toDot(x, wide), toDot(z, wide)];
  }

  private plant(): void {
    const { beings, land } = this.world;
    const room = new Set<string>();
    const trees = beings.filter((b) => b.thing.group === 'Trees and bushes')
      .sort((a, b) => a.at[14] - b.at[14]);
    for (const { thing, at } of trees) {
      const [x, y] = this.dot(at[12], at[14]);
      const square = `${Math.floor(x / APART)},${Math.floor(y / APART)}`;
      const clear = [land.toRail, land.toLane, land.toHome].every((list) => land.gap(list, at[12], at[14]) > 6);
      if (room.has(square) || !clear) continue; // what you find your way by is not grown over
      room.add(square);
      press(this.still, STAMPS[thing.id === 'spruce' ? 'spruce' : 'maple'], x, y);
    }
  }
  private build(): void {
    const { beings, land: { map } } = this.world;
    const front = (b: Being): number => (b.thing.id === 'station' ? Infinity : b.at[14]); // nothing stands before the station
    const homes = beings.filter((b) => b.thing.id in STANDS).sort((a, b) => front(a) - front(b));
    for (const { thing, at } of homes) press(this.still, STAMPS[STANDS[thing.id]], ...this.dot(at[12], at[14]));
    for (const { x, y } of this.stops().slice(1)) press(this.still, STAMPS.halt, x, y);
    write(this.still, map.name.toUpperCase(), ...this.dot(...map.names.lake));
    write(this.still, 'GLACIER', ...this.dot(...map.names.ice));
  }

  /** Every stop on the line, and where its platform is on the map. */
  stops(): { name: string; x: number; y: number }[] {
    const { railway } = this.world.land;
    return railway.stops.map(({ name, at }) => {
      const p = along(railway, at - PLATFORM);
      const [x, y] = this.dot(p.x, p.z);
      return { name, x, y };
    });
  }
  /** The way you will ride, in dashes that run on towards where you are going. */
  private way(c: Chart, beat: number): void {
    const { railway } = this.world.land;
    const ride = ahead(this.world);
    let [last, k] = ['', 0];
    for (let far = 0; ride && far < ride.long; far += 0.5) {
      const p = along(railway, ride.from + far);
      const [x, y] = this.dot(p.x, p.z).map(Math.round);
      if (`${x},${y}` === last) continue;
      last = `${x},${y}`;
      c.put(x, y, (((k++ - beat) % 6) + 6) % 6 < 4 ? INK.gold : INK.red);
    }
  }

  /** The map as it is now. `blink` is whether your own mark shows, and `beat` how far the dashes have run. */
  now(blink = true, beat = 0): Chart {
    const c = this.still.copy();
    this.way(c, beat);
    const to = chosen(this.world);
    for (const s of this.stops()) if (s.name === to?.name) press(c, STAMPS.frame, s.x, s.y);
    this.stops().slice(1).forEach(({ name, x, y }) => { // the town has its name on the lake
      const half = widthOf(name) / 2 + 2;
      write(c, name.toUpperCase(), Math.max(half, Math.min(WIDE - half, x)), y - OVER, name === to?.name ? INK.gold : INK.white);
    });
    const { beings, state: { season } } = this.world;
    const seen: { kind: string; x: number; y: number }[] = [];
    for (const { thing, placement, at } of beings) {
      const out = thing.about?.(placement.look, { season, ice: 0 }) ?? 1; // in winter the cattle are indoors
      const kind = MOVES[thing.id];
      if (!kind || out < 0.5) continue;
      const [x, y] = this.dot(at[12], at[14]);
      if (seen.some((s) => s.kind === kind && Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) < HERD)) continue;
      seen.push({ kind, x, y });
      press(c, STAMPS[kind], x, y);
    }
    for (const kind of ['coach', 'engine'] as const) {
      for (const b of beings) if (b.thing.id === kind) press(c, STAMPS[kind], ...this.dot(b.at[12], b.at[14]));
    }
    if (blink) {
      const { x, z, turn } = this.you();
      press(c, ARROWS[facing(turn)], ...this.dot(x, z));
    }
    return c;
  }
  /** Where you are, and which way you look. On the train, both go with your carriage. */
  you(): { x: number; z: number; turn: number } {
    const { beings, state: { you } } = this.world;
    const coaches = you.aboard ? beings.filter((b) => b.thing.id === 'coach') : [];
    const seat = (coaches[1] ?? coaches[0])?.at;
    return seat ? { x: seat[12], z: seat[14], turn: you.turn + Math.atan2(seat[8], seat[10]) } : you;
  }
}

/** Which of eight ways you look. At a turn of 0 you look north, and a turn goes against the clock. */
export const facing = (turn: number): number => ((Math.round((-turn / TAU) * 8) % 8) + 8) % 8;
