import type { Standing } from '../core/registry.ts';
// Who is let in to the open world. A new thing starts as a 'drawing': it is in the
// catalogue only. When it looks right there and passes `npm test`, change its word to
// 'world' and it appears wherever it asks to be.
export const ADMITTED: Readonly<Record<string, Standing>> = {
  track: 'world', bridge: 'world', platform: 'world', station: 'world', engine: 'world', coach: 'world',
  clock: 'world', 'weather-house': 'world', 'nest-box': 'world', 'map-board': 'world', halt: 'world',
  farmhouse: 'world', barn: 'world', stalled: 'world', footbridge: 'world', lamp: 'world', bench: 'world', chapel: 'world',
  spruce: 'world', maple: 'world', flowers: 'world', cow: 'world', hare: 'world', duck: 'world', duckling: 'world', rabbit: 'world', burrow: 'world',
  fox: 'world', sheep: 'world', lamb: 'world',
  'flower-foxglove': 'world', 'flower-lupin': 'world', 'flower-cornflower': 'world', 'flower-cowslip': 'world', 'flower-clover': 'world',
  'flower-gentian': 'world', 'flower-edelweiss': 'world', 'flower-crocus': 'world', 'flower-forget-me-not': 'world',
  // drawn and not let in yet, one to a line, so that two changes at once do not get in each other's way
  larch: 'drawing',
  birch: 'drawing',
  boulder: 'drawing',
  garden: 'drawing',
  'garden-bed': 'drawing',
};
