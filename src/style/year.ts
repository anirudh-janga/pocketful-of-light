import { mix } from '../lib/numbers.ts';
import { light } from './light.ts';
const IN_AUTUMN = 0.42; // of the leaves are down when autumn is at its height
/** How many leaves have fallen: none in summer, all by winter, and new ones by spring. */
export function fallen(season: number): number {
  const s = ((season % 4) + 4) % 4;
  if (s <= 1) return 0;
  if (s <= 2) return mix(0, IN_AUTUMN, s - 1);
  return s <= 3 ? mix(IN_AUTUMN, 1, s - 2) : 4 - s;
}
/** The seasons: 0 spring, 1 summer, 2 autumn, 3 winter, or anything in between. `ice` is how much
 * of a lake is frozen, 0 to 1; if you do not say, it freezes right over in winter. */
export function setSeason(season: number, ice?: number): void {
  const near = (k: number): number => Math.max(0, 1 - Math.min(Math.abs(season - k), 4 - Math.abs(season - k)));
  light.uSpring.value = near(0);
  light.uAutumn.value = near(2);
  light.uSnow.value = near(3);
  light.uFall.value = fallen(season);
  light.uIce.value = ice ?? near(3);
}
