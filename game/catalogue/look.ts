// Where you look from, and the light of the hour. Nothing here knows the page or the graphics chip.
// Places are (right, away, up), as the picture of the village is turned.
export type V3 = readonly [number, number, number];
export interface Box { low: V3; high: V3 }
/** You go round `at`, which stays in the middle, `far` away from it. */
export interface Eye { at: V3; far: number; yaw: number; pitch: number }

export const RAD = Math.PI / 180;
/** How high the picture sees, from its lower to its upper edge, in degrees. */
export const WIDE = 34;
export const NEAREST = .45, FARTHEST = 60;
const TILT = [-80 * RAD, 30 * RAD] as const;
/** How much of the picture is left free under a thing. */
const BELOW = .12;
/** How the village lies in the picture. */
const PSI = .5236;
export const NORTH = [Math.cos(PSI), Math.sin(PSI)] as const;

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const along = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** The village's own (along the rails, away, up) to (right, away, up), and back. */
export const eyed = ([x, y, z]: V3): V3 => [x * NORTH[0] + y * NORTH[1], y * NORTH[0] - x * NORTH[1], z];
export const village = ([u, g, z]: V3): V3 => [u * NORTH[0] - g * NORTH[1], u * NORTH[1] + g * NORTH[0], z];

/** Right, up and ahead, one after the other. */
export function basis({ yaw, pitch }: Pick<Eye, 'yaw' | 'pitch'>): { right: V3; up: V3; ahead: V3; nine: number[] } {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const right: V3 = [cy, -sy, 0], up: V3 = [-sy * sp, -cy * sp, cp], ahead: V3 = [sy * cp, cy * cp, sp];
  return { right, up, ahead, nine: [...right, ...up, ...ahead] };
}
export const lens = (): number => 1 / Math.tan(WIDE * RAD / 2);

/** Keeps the eye above the ground and within reach. */
export function held(e: Eye): Eye {
  const far = clamp(e.far, NEAREST, FARTHEST);
  const at: V3 = [e.at[0], e.at[1], Math.max(.02, e.at[2])];
  // ahead points down by the pitch, so the eye stands at at.z - far * sin(pitch)
  const most = Math.asin(clamp((at[2] - .07) / far, -1, 1));
  return { at, far, yaw: e.yaw, pitch: clamp(e.pitch, TILT[0], Math.min(TILT[1], most)) };
}
export const stands = (e: Eye): V3 => along(e.at, basis(e).ahead, -e.far);

/** The whole thing in the picture, seen from one side and a little from above. `shape` is the picture's width by its height,
 * and `hidden` how much of it, from the top, lies under words. */
export function whole(box: Box, from: number, shape: number, hidden = 0): Eye {
  const mid = eyed([0, 1, 2].map((k) => (box.low[k] + box.high[k]) / 2) as unknown as V3), yaw = from * RAD, pitch = -8 * RAD;
  const { right, up, ahead } = basis({ yaw, pitch });
  const off = (a: V3, d: V3): number => a.reduce((n, v, k) => n + (v - mid[k]) * d[k], 0);
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => eyed([0, 1, 2].map((k) => (c >> k & 1 ? box.high : box.low)[k]) as unknown as V3));
  const tall = (1 - hidden - BELOW) / lens(), wide = .92 * shape / lens();
  // each corner has to fit, and the near ones look larger
  const far = Math.max(...corners.map((c) => Math.max(Math.abs(off(c, up)) / tall, Math.abs(off(c, right)) / wide) - off(c, ahead)));
  return held({ at: along(mid, up, (hidden - BELOW) * far / lens()), far, yaw, pitch });
}

export const turned = (e: Eye, dx: number, dy: number): Eye => held({ ...e, yaw: e.yaw + dx, pitch: e.pitch + dy });
export const nearer = (e: Eye, by: number): Eye => held({ ...e, far: e.far * by });
/** Moves what is in the middle, by parts of the picture's height. */
export function moved(e: Eye, dx: number, dy: number): Eye {
  const { right, up } = basis(e), k = 2 * e.far / lens();
  return held({ ...e, at: along(along(e.at, right, -dx * k), up, dy * k) });
}
/** The place that is seen at a spot of the picture (-1 to 1 both ways), `deep` ahead of the eye. */
export function spot(e: Eye, x: number, y: number, deep: number, shape: number): V3 {
  const { right, up, ahead } = basis(e), k = deep / lens();
  return along(along(along(stands(e), ahead, deep), right, x * k * shape), up, y * k);
}
/** Goes up to a place, from the side you see it from. */
export const leaned = (e: Eye, at: V3, far: number): Eye => held({ ...e, at, far });

// ---- the light, with the village's own figures for the hour
export interface Light { id: string; name: string; dusk: number; day: V3 }
export const LIGHTS: readonly Light[] = [
  { id: 'day', name: 'Day', dusk: 0, day: [1.03, 1.03, 1.01] },
  { id: 'evening', name: 'Evening', dusk: .34, day: [1.08, .86, .78] },
  { id: 'lamplight', name: 'Lamplight', dusk: 1, day: [1, 1, 1] },
];
/** Colors of the sky, and where the sun stands. */
export function air({ dusk: d, day }: Light): { haze: V3; top: V3; sunny: V3 } {
  const night = d * d * (3 - 2 * d), low = clamp(4.8 * (1 - day[2]) * (1 - d) + 4 * d * (1 - d), 0, 1);
  const tone = (a: V3, b: V3, c: V3): V3 => a.map((v, k) => mix(mix(v, b[k], low), c[k], night)) as unknown as V3;
  const high = .63 - .60 * clamp(d * 2.2, 0, 1);
  return {
    haze: tone([.60, .79, .95], [1, .70, .50], [.16, .22, .40]), top: tone([.28, .56, .86], [.45, .48, .74], [.05, .08, .20]),
    sunny: [-.9898 * Math.cos(high), .1426 * Math.cos(high), Math.sin(high)],
  };
}
/** Where the sun stood when the light was painted on the models. */
export const PAINTED_SUN: V3 = [-.866, .13, .48];

// ---- what stands in an address: #bakery/lamplight/1
export interface Address { id: string; light: string; look: number }
export function readAddress(hash: string): Address {
  const [id = '', light = '', look = ''] = decodeURIComponent(hash.replace(/^#/, '')).split('/');
  return { id, light: LIGHTS.some((l) => l.id === light) ? light : 'day', look: /^\d+$/.test(look) ? +look : 0 };
}
export const writeAddress = ({ id, light, look }: Address): string => `#${id}${look || light !== 'day' ? `/${light}` : ''}${look ? `/${look}` : ''}`;
