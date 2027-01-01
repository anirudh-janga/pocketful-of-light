import type { Study } from './habits.ts';
import { BLOOMS } from './blooms.ts';
import { BOLD } from './bold.ts';
import { SHRUBS } from './shrubs.ts';
import { FOLIAGE } from './foliage.ts';
import { WATER } from './water.ts';
import { DAISIES } from './daisies.ts';
import { HEADS } from './heads.ts';
import { SPIRES } from './spires.ts';

/** Plants drawn from the photographs in `references/`, by species. (A species not here yet uses its general shape.) */
export const STUDIES: Record<string, Study> = {
  ...DAISIES,
  ...SPIRES,
  ...HEADS,
  ...BLOOMS,
  ...BOLD,
  ...SHRUBS,
  ...WATER,
  ...FOLIAGE,
};
