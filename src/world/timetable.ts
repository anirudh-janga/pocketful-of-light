import { along } from '../map/railway.ts';
import type { Railway } from '../map/railway.ts';
import type { RailSpot } from '../core/thing.ts';
import { smooth } from '../lib/numbers.ts';
// Where the train is at any moment. It is worked out from the time alone, so nothing
// about it has to be saved, and it can never drift.
export const SPEED = 2.6; // units a second: about 28 km/h, a slow mountain train
export const WAIT = 24; // seconds at the platform
const EASE = 16; // units to slow down in, and to gather speed again

/** Seconds for one trip round, with the stop. */
export function roundTrip(length: number): number {
  return WAIT + (length + EASE * 2) / SPEED;
}

/** The moment a visit begins: rolling in past the village, with the station half a minute away. */
export const opening = (length: number): number => roundTrip(length) - 30;

/** How far it has gone since it last stood at the station. */
export function gone(length: number, time: number): { distance: number; speed: number } {
  const whole = roundTrip(length);
  const t = ((time % whole) + whole) % whole;
  if (t < WAIT) return { distance: 0, speed: 0 };
  const going = t - WAIT;
  const easing = (EASE * 2) / SPEED; // half the speed on average, so twice as long
  const left = whole - t;
  if (going < easing) return { distance: (SPEED * going * going) / (2 * easing), speed: (SPEED * going) / easing };
  if (left < easing) return { distance: length - (SPEED * left * left) / (2 * easing), speed: (SPEED * left) / easing };
  return { distance: EASE + (going - easing) * SPEED, speed: SPEED };
}

export function trainAt(r: Railway, time: number, back: number): RailSpot {
  const g = gone(r.length, time);
  const from = (r.station / r.x.length) * r.length;
  // the wheels turn by how far it has gone in all, not just this time round
  const trips = Math.floor(time / roundTrip(r.length));
  return { ...along(r, from + g.distance - back), gone: trips * r.length + g.distance - back, speed: g.speed };
}

export const standing = (r: Railway, time: number): boolean => gone(r.length, time).speed < 0.02;
/** How near the train has to be before anybody waiting would look up. */
export const isNear = (gap: number): number => smooth(24, 8, gap);
