import { along } from '../map/railway.ts';
import type { Railway, Stop } from '../map/railway.ts';
import type { RailSpot } from '../core/thing.ts';
// Where the train is at any moment. It is worked out from the time alone, so nothing
// about it has to be saved, and it can never drift.
export const SPEED = 2.6; // units a second: about 28 km/h, a slow mountain train
export const WAIT = 24; // seconds at the platform
const EASE = 16; // units to slow down in, and to gather speed again

/** How far the line goes from one stop to the next. */
function leg({ stops, length }: Railway, k: number): number {
  const on = stops[(k + 1) % stops.length].at - stops[k].at;
  return on > 0 ? on : on + length;
}
/** Seconds from coming to rest at one stop until it rests at the next. */
const takes = (r: Railway, k: number): number => WAIT + (leg(r, k) + EASE * 2) / SPEED;

/** Seconds for one trip round, with every stop. */
export const roundTrip = (r: Railway): number => r.stops.reduce((sum, _, k) => sum + takes(r, k), 0);

/** The moment a visit begins: rolling in past the village, with the station half a minute away. */
export const opening = (r: Railway): number => roundTrip(r) - 30;

/** How far it has gone since it last stood at the station, and the stop it stands at, or left last. */
function gone(r: Railway, time: number): { distance: number; speed: number; stop: number } {
  const whole = roundTrip(r);
  let t = ((time % whole) + whole) % whole;
  let before = 0;
  let stop = 0;
  while (stop < r.stops.length - 1 && t >= takes(r, stop)) {
    t -= takes(r, stop);
    before += leg(r, stop++);
  }
  if (t < WAIT) return { distance: before, speed: 0, stop };
  const going = t - WAIT;
  const easing = (EASE * 2) / SPEED; // half the speed on average, so twice as long
  const left = takes(r, stop) - t;
  if (going < easing) return { distance: before + (SPEED * going * going) / (2 * easing), speed: (SPEED * going) / easing, stop };
  if (left < easing) return { distance: before + leg(r, stop) - (SPEED * left * left) / (2 * easing), speed: (SPEED * left) / easing, stop };
  return { distance: before + EASE + (going - easing) * SPEED, speed: SPEED, stop };
}

export function trainAt(r: Railway, time: number, back: number): RailSpot {
  const g = gone(r, time);
  // the wheels turn by how far it has gone in all, not just this time round
  const trips = Math.floor(time / roundTrip(r));
  return { ...along(r, r.stops[0].at + g.distance - back), gone: trips * r.length + g.distance - back, speed: g.speed };
}

/** The stop it stands at, or null while it is on its way. */
export function standing(r: Railway, time: number): Stop | null {
  const { stop, speed } = gone(r, time);
  return speed < 0.02 ? r.stops[stop] : null;
}
/** The stop it stands at, or else the next one it comes to. */
export function heading(r: Railway, time: number): Stop {
  const { stop, speed } = gone(r, time);
  return standing(r, time) ?? r.stops[speed > 0 ? (stop + 1) % r.stops.length : stop];
}
/** How far along the line the front of the engine is. */
export const frontOf = (r: Railway, time: number): number => r.stops[0].at + gone(r, time).distance;
/** Seconds until it next comes to rest at a stop: none while it stands there. */
export function restsIn(r: Railway, time: number, stop: Stop): number {
  if (standing(r, time) === stop) return 0;
  const whole = roundTrip(r);
  const k = r.stops.indexOf(stop);
  const begins = r.stops.slice(0, k).reduce((sum, _, i) => sum + takes(r, i), 0);
  return (((begins - time) % whole) + whole) % whole;
}
