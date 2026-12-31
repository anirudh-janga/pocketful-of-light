import type { Drawn } from '../draw/crowd.ts';
import { stand } from '../lib/matrix.ts';
import { garden } from '../things/garden.ts';
import { gardenBed } from '../things/garden-beds.ts';
import { plantedIn } from '../things/garden-plan.ts';
import { crowdOf } from './crowded.ts';
import type { Entry } from './entry.ts';
// A garden with something in every bed, as it stands beside a home.
export const GARDENS: readonly Entry[] = [{
  id: 'garden-planted', name: 'Kitchen garden, planted', group: 'Round the houses', from: [0.5, 0.42], looks: garden.looks,
  about: 'What grows tall is to the north. Try the four seasons: what is sown in spring is ripe by autumn.',
  make: (look) => {
    const at = stand(0, 0, 0);
    let season = 1;
    let act = '';
    const list = (): Drawn[] => [
      { thing: garden, look, seed: 1, at, pose: null },
      ...plantedIn(look, at, 0).map((p): Drawn => ({ ...p, thing: gardenBed, pose: null, about: gardenBed.about!(p.look, { season, ice: 0 }) })),
    ];
    const made = crowdOf(list);
    return {
      ...made, size: [2.2, 0.8, 2.2], acts: [['', 'As the season is'], ['year', 'A year in twenty seconds']],
      act: (id) => { act = id; },
      light: (t) => (act ? { season: (t / 5) % 4 } : {}),
      view: (seen) => {
        season = seen.season;
        made.view!(seen);
      },
      forget: () => made.crowd.forget(),
    };
  },
}];
