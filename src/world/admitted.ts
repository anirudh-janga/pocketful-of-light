import type { Standing } from '../core/registry.ts';
// Who is let in to the open world. A new thing starts as a 'drawing': it is in the
// catalogue only. When it looks right there and passes `npm test`, change its word to
// 'world' and it appears wherever it asks to be.
export const ADMITTED: Readonly<Record<string, Standing>> = {
  track: 'world', bridge: 'world', platform: 'world', station: 'world', engine: 'world', coach: 'world',
  farmhouse: 'world', barn: 'world', stalled: 'world', footbridge: 'world', lamp: 'world',
  spruce: 'world', maple: 'world', flowers: 'world', cow: 'world', hare: 'world',
  'flower-foxglove': 'drawing', 'flower-lupin': 'drawing', 'flower-cornflower': 'drawing', 'flower-cowslip': 'drawing', 'flower-clover': 'drawing',
  chapel: 'drawing', larch: 'drawing', birch: 'drawing', boulder: 'drawing', fox: 'drawing', duck: 'drawing', duckling: 'drawing',
};
