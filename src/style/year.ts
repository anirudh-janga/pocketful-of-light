import { light } from './light.ts';
// The seasons: 0 spring, 1 summer, 2 autumn, 3 winter, or anything in between.
export function setSeason(season: number): void {
  const near = (k: number): number => Math.max(0, 1 - Math.min(Math.abs(season - k), 4 - Math.abs(season - k)));
  light.uSpring.value = near(0);
  light.uAutumn.value = near(2);
  light.uSnow.value = near(3);
}
