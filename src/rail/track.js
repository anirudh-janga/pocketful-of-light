import { W, H, T, isWater } from '../world/world.js';

// Edges of a tile: 0 north, 1 east, 2 south, 3 west.
export const opp = (e) => (e + 2) & 3;

// The six ways two edges can be joined inside a tile, as bit positions.
export const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
export const pairBit = (a, b) => {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return 1 << PAIRS.findIndex(([x, y]) => x === lo && y === hi);
};

// Tile-based track: each tile knows which of its edges are joined (pairs) and
// which edges end in a buffer stop (stubs). Trains follow pairs.
export class Track {
  constructor(world) {
    this.world = world;
    this.pairs = new Uint8Array(W * H);
    this.stubs = new Uint8Array(W * H);
    this.tiles = new Set(); // indices with any track
  }

  has(i) { return this.pairs[i] !== 0 || this.stubs[i] !== 0; }

  // Edges a tile already uses.
  edges(i) {
    let m = this.stubs[i];
    PAIRS.forEach(([a, b], k) => { if (this.pairs[i] & (1 << k)) m |= (1 << a) | (1 << b); });
    return m;
  }

  join(i, a, b) {
    if (a === b) return;
    this.pairs[i] |= pairBit(a, b);
    this.stubs[i] &= ~((1 << a) | (1 << b));
  }

  // Attach an end of a new line to whatever a tile already has.
  attach(i, e) {
    const used = this.edges(i);
    if (used & (1 << e)) return;
    if (!used) { this.stubs[i] |= 1 << e; return; }
    for (let x = 0; x < 4; x++) if (x !== e && used & (1 << x)) this.join(i, x, e);
  }

  // Lay track along a 4-connected path of tile indices.
  lay(path) {
    if (path.length < 2) return;
    const dirTo = (a, b) => {
      const dx = (b % W) - (a % W), dy = Math.floor(b / W) - Math.floor(a / W);
      return dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3;
    };
    for (let k = 0; k < path.length; k++) {
      const i = path[k];
      const back = k > 0 ? dirTo(i, path[k - 1]) : -1;
      const fwd = k < path.length - 1 ? dirTo(i, path[k + 1]) : -1;
      if (back >= 0 && fwd >= 0) this.join(i, back, fwd);
      else this.attach(i, back >= 0 ? back : fwd);
      this.tiles.add(i);
    }
  }

  isBridge(i) {
    return isWater(this.world.tiles[i]);
  }

  isTunnel(i) {
    return this.world.tiles[i] === T.STONE;
  }
}
