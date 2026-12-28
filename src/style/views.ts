// The pictures that say what the style is. Each one watches over something different.
export interface View { hour: number; season: number; from: readonly number[]; to: readonly number[] }
const [FROM, TO] = [[-1, 3.4, 6.5], [-0.8, 0.8, -3]];
export const VIEWS: Record<string, View> = {
  'summer day': { hour: 11, season: 1, from: FROM, to: TO },
  'spring morning': { hour: 6.6, season: 0, from: FROM, to: TO },
  'summer sunset': { hour: 19.6, season: 1, from: FROM, to: TO },
  'moonlit night': { hour: 23, season: 1, from: FROM, to: TO },
  'autumn day': { hour: 14, season: 2, from: FROM, to: TO },
  'winter day': { hour: 12, season: 3, from: FROM, to: TO },
  'close to a wall': { hour: 11, season: 1, from: [-4.6, 1.4, -1.6], to: [-3.6, 0.9, -4] },
  'close to the leaves': { hour: 15, season: 1, from: [-0.6, 2, -3.2], to: [-0.7, 1.1, -6.4] },
  'down in the grass': { hour: 16, season: 1, from: [2.6, 0.95, 1.6], to: [-1, 0.75, -3.6] },
  'stars overhead': { hour: 0.2, season: 1, from: [0, 2, 6], to: [1, 9, -1] },
  'the pond and the sky': { hour: 11, season: 1, from: [3, 1.6, 12], to: [8, 0.6, 2] },
};
