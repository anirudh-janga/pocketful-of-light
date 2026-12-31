import type { Stop } from '../map/railway.ts';
import { along } from '../map/railway.ts';
import { frontOf, heading, restsIn, standing } from './timetable.ts';
import type { World } from './world.ts';
// Where you want to ride to, and what there is to say about it. Everything but `choose` only looks.
const MIDDLE = 8; // units behind the front of the train: the middle of a platform
const HERE = 9; // and nearer to it than this, you are at that stop

/** The stop you have chosen on the map. */
export const chosen = ({ land, state }: World): Stop | null => land.railway.stops.find((s) => s.name === state.bound) ?? null;

/** The stop that is nearest to you, and how far off it is. */
export function nearest({ land: { railway }, state: { you } }: World): { stop: Stop; far: number } {
  const all = railway.stops.map((stop) => {
    const p = along(railway, stop.at - MIDDLE);
    return { stop, far: Math.hypot(p.x - you.x, p.z - you.z) };
  });
  return all.reduce((a, b) => (b.far < a.far ? b : a));
}
/** The stop you are at: on its platform, or on a train that stands there. */
export function here(world: World): Stop | null {
  const { land, state } = world;
  if (state.you.aboard) return standing(land.railway, state.time);
  const { stop, far } = nearest(world);
  return far < HERE ? stop : null;
}

/** You press a stop on the map. The same one again, or the one you are at, and you are going nowhere in particular. */
export function choose(world: World, name: string): void {
  const { state } = world;
  state.bound = state.bound === name || here(world)?.name === name ? null : name;
}

const minutes = (seconds: number): string => {
  const whole = Math.round(seconds / 60);
  return seconds < 50 ? 'in less than a minute' : `in ${whole} ${whole === 1 ? 'minute' : 'minutes'}`;
};
/** What is written under the map. */
export function told(world: World): string {
  const { land: { railway }, state: { time, you } } = world;
  const to = chosen(world);
  if (!to) return 'Choose a stop, and ride there.';
  if (here(world) === to) return `This is ${to.name}.`;
  if (you.aboard) return `You will be at ${to.name} ${minutes(restsIn(railway, time, to))}.`;
  const from = nearest(world).stop;
  if (from === to) return `${to.name} is the nearest stop to you. You can walk there.`;
  const train = standing(railway, time) === from ? `is waiting at ${from.name}` : `comes to ${from.name} ${minutes(restsIn(railway, time, from))}`;
  return `The train to ${to.name} ${train}.`;
}
/** What is said on the way to the stop you chose, once it is the next one. Nothing, most of the time. */
export function announced(world: World): string {
  const { land: { railway }, state: { time, you } } = world;
  const to = chosen(world);
  if (!to || !you.aboard) return '';
  if (standing(railway, time) === to) return `This is ${to.name}.`;
  return !standing(railway, time) && heading(railway, time) === to ? `Next stop: ${to.name}.` : '';
}

/** The part of the line you will ride, as distances along it: from the train you are on, or the nearest stop. */
export function ahead(world: World): { from: number; long: number } | null {
  const { land: { railway }, state: { time, you } } = world;
  const to = chosen(world);
  if (!to) return null;
  const from = you.aboard ? frontOf(railway, time) : nearest(world).stop.at;
  return { from, long: (((to.at - from) % railway.length) + railway.length) % railway.length };
}
