import { ISLES } from '../isles/here.js';
import { M } from '../solid.js';
import { lining } from '../track.js';
import { sleeper, bank, arch, pier, mouth, STONE } from '../lib/railway.js';
import { platform, platformLamp, PLATFORM } from '../lib/yard.js';
import { dice } from '../util.js';
import { PLACE_NAMES } from './buildings.js';
import { group, solid, still } from './make.js';
// The line itself, in the pieces it is built from.
const at = (x) => M(x, 0, 0);
const OPEN = Object.values(ISLES), named = (I) => PLACE_NAMES[I.id];
const LONG = 0.45; // from one sleeper to the next
const lay = (S, n, each) => {
  for (let k = 0; k < n; k++) each(S, at((k - (n - 1) / 2) * LONG));
};
export const railway = [
  { id: 'track', name: 'Track', make: still((S) => {
    const any = dice(5);
    lay(S, 14, (to, f) => sleeper(to, f, LONG, any));
  }) },
  { id: 'track-bank', name: 'Track on a gravel bank', make: still((S) => {
    const any = dice(5);
    lay(S, 14, (to, f) => { bank(to, f, LONG, 1, any); sleeper(to, f, LONG, any); });
  }) },
  { id: 'arch', name: 'One arch of a bridge', looks: OPEN.map(named), make: (k) => ({ object: solid((S) => {
    const stone = OPEN[k].stone || STONE;
    arch(S, at(0), 0, stone);
    for (const x of [-1.8, 1.8]) pier(S, at(x), stone[1], 5);
  }) }) },
  { id: 'tunnel-mouth', name: 'Tunnel mouth', from: [-1.2, 0.15], make: still((S) => mouth(S, at(0), 1)) },
  { id: 'tunnel', name: 'Inside the tunnel', inside: true, ground: false, make() {
    const straight = (s, out) => Object.assign(out, { x: s, y: 0, z: 0 });
    return { object: group(lining(-20, 20, straight)), eye: { x: 0, y: 0.9, z: 0 }, look: [Math.PI / 2, 0] };
  } },
  { id: 'platform', name: 'Station platform', looks: OPEN.map(named),
    hour: 19, make: (k) => ({ object: solid((S) => {
      const look = { ...PLATFORM, ...OPEN[k].platform };
      for (let x = -4; x <= 4; x += 0.5) platform(S, { x, y: 0.34, z: -1.5 }, [0, 1], 0, look);
      for (const x of [-4, 1]) platformLamp(S, x, 0.34, 0.5, 0, look);
    }) }) },
];
