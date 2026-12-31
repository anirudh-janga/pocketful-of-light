import * as THREE from 'three';
import type { Pose, Senses } from '../core/thing.ts';
import { afloat, swim, swimmer } from '../abilities/swim.ts';
import { STILL } from '../lib/matrix.ts';
import { duck, duckling } from '../things/duck.ts';
import { crowdOf, pool } from './crowded.ts';
import type { Entry, Made } from './entry.ts';
// A pond to try things on that swim together, before they go out on the lake. You can stand on
// its shore, or walk round it, and see what they do.
const WIDE = 3.6;
const YOUNG = 5;

function family(): Made {
  const water = pool(WIDE);
  let act = '';
  const seen = (time: number): Senses => {
    const a = act === 'round' ? time * 0.25 : 0.4;
    return {
      time, hour: 11, season: 1, act: act === 'pet' ? 'pet' : '', visitor: act ? [Math.sin(a) * (WIDE + 0.3), Math.cos(a) * (WIDE + 0.3)] : null,
      others: all.map((one) => one.at), ground: () => 0, dry: () => false, free: () => true, lake: (x, z) => Math.hypot(x, z) - WIDE,
      rail: () => ({ x: 0, y: 0, z: 0, turn: 0, climb: 0, gone: 0, speed: 0 }),
    };
  };
  const all = Array.from({ length: YOUNG + 2 }, (_, place) => ({
    thing: place < 2 ? duck : duckling, look: place === 0 ? 1 : 0, seed: 3, state: swimmer(3, STILL, place),
    at: STILL, pose: null as Pose | null,
  }));
  const step = (time: number, dt: number): void => {
    const senses = seen(time);
    for (const one of all) {
      one.state = swim(one.state, senses, dt);
      one.at = afloat(one.state);
      one.pose = one.thing.pose!(one.state, senses);
    }
  };
  const made = crowdOf(() => all);
  const pond = new THREE.Group().add(water, made.object);
  const update = (time: number, dt: number): void => {
    step(time, dt);
    const middle = (k: 12 | 14): number => all.reduce((sum, one) => sum + one.at[k], 0) / all.length;
    pond.position.set(-middle(12), 0, -middle(14)); // held in the middle, so that you can stay close
  };
  update(0, 0);
  return {
    ...made, object: new THREE.Group().add(pond), size: [1.1, 0.3, 1.1], told: [WIDE * 6, WIDE * 6, 0],
    act: (id) => { act = id; }, update,
    forget: () => {
      water.geometry.dispose();
      made.forget?.();
    },
  };
}

export const PONDS: readonly Entry[] = [{
  id: 'duck-family', name: 'A duck family', group: 'Animals', ground: false, from: [0.5, 0.4],
  about: 'The ducklings follow the way their mother went. When you stand on the shore, they come to see you.',
  acts: [['', 'Out for a swim'], ['come', 'Stand on the shore'], ['round', 'Walk round the pond'], ['pet', 'Pet them all']],
  make: family,
}];
