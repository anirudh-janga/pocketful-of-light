import { clamp, curve, smooth } from '../lib/numbers.ts';
import type { MapPlan, StreamPlan } from './types.ts';
// Running water. A stream's course is given; how high it runs is worked out, so that
// it only ever goes downhill.
export interface WaterSpot { x: number; y: number; z: number; half: number }
export interface Stream { name: string; leaves: boolean; half: number; spots: WaterSpot[] }

const STEP = 0.8;
const LEAST = 0.0025; // even slow water drops a little: a quarter of a percent

export function runStream(map: MapPlan, plan: StreamPlan): Stream {
  const line = curve(plan.course, STEP);
  const spots: WaterSpot[] = [];
  let y = Infinity;
  line.forEach(([x, z], i) => {
    const inLake = map.lake(x, z) < 0;
    const land = map.terrain(x, z) - 0.55;
    y = Math.min(y - LEAST * STEP, inLake ? 0 : land);
    if (plan.leaves) y = i === 0 ? -0.02 : Math.min(y, -0.02);
    else y = Math.max(y, -0.02); // it ends at the lake, not under it
    const spring = plan.leaves ? 1 : clamp(0.35 + i / 60);
    spots.push({ x, y, z, half: plan.half * spring });
  });
  return { name: plan.name, leaves: !!plan.leaves, half: plan.half, spots };
}

/** How the ground lies beside running water: a bed, then a bank that eases into the land. */
export function bank(land: number, water: number, gap: number, half: number): number {
  const bed = water - 0.12 - 0.5 * smooth(half, 0, gap) * Math.min(1, half);
  if (gap < half) return bed;
  const lip = water + 0.28;
  const out = gap - half;
  if (out < 0.7) return bed + (lip - bed) * smooth(0, 0.7, out);
  const reach = 5 + Math.abs(land - lip) * 1.1;
  return lip + (land - lip) * smooth(0.7, reach, out);
}
