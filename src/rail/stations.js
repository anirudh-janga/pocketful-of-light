import { TILE, W, H, isWater, KINDS, BUILT } from '../world/world.js';
import { pairBit } from './track.js';
import { stationSprite, drawPlatform, drawFlowers } from '../art/stationart.js';

const NS = pairBit(0, 2);

// Stations sit on three straight tiles of track, with a platform and a
// building on one side. Each is named after the town it serves.
export class Stations {
  constructor(game) {
    this.game = game;
    this.world = game.world;
    this.track = game.track;
    this.list = [];
    this.at = new Int16Array(W * H); // side tiles: station id + 1
  }

  // Tiles a station occupies beside its rails: the platform row, then the
  // building's plot behind it.
  footprint(x, y, vertical, side) {
    const out = [];
    for (let a = -1; a <= 1; a++) {
      if (vertical) { out.push([x + side, y + a]); for (let b = 2; b <= 4; b++) out.push([x + side * b, y + a]); }
      else {
        // south of the line the building's height rises toward the rails, so
        // its plot is two rows deep
        out.push([x + a, y + side]); out.push([x + a, y + side * 2]);
        if (side > 0) out.push([x + a, y + 3]);
      }
    }
    return out;
  }

  // Open a station on the track at (x, y), with its platform on `side`: in a
  // town, or beside an industry. Null if the land has no room for it.
  open(x, y, side, townId, industry) {
    const w = this.world, vertical = !!(this.track.pairs[y * W + x] & NS);
    const sideTiles = this.footprint(x, y, vertical, side).map(([fx, fy]) => fy * W + fx);
    if (sideTiles.some((j) => { const k = KINDS[w.objKind[j]]; return isWater(w.tiles[j]) || this.track.has(j) || this.at[j] || (k && BUILT.has(k)); })) return null;
    const id = this.list.length + 1, town = w.towns[townId] || null;
    for (const j of sideTiles) { w.objKind[j] = 0; this.at[j] = id; }
    const style = !town ? 'halt' : town.kind === 'city' ? 'grand' : town.kind === 'town' ? 'station' : 'halt';
    const s = { id, x, y, vertical, side, sideTiles, style, townId, industry, waiting: 0, name: industry ? industry.name : this.nameFor(x, y, town), flowers: !industry && id % 2 === 0 };
    if (town) s.waiting = 2 + (id % 4);
    this.list.push(s);
    return s;
  }

  nameFor(x, y, town) {
    const taken = new Set(this.list.map((s) => s.name));
    const dir = Math.abs(x - town.x) > Math.abs(y - town.y) ? (x > town.x ? 'East' : 'West') : y > town.y ? 'South' : 'North';
    return ['', ` ${dir}`, ' Junction', ' Road', ' Parkway', ' Bridge'].map((n) => town.name + n).find((n) => !taken.has(n)) || town.name;
  }

  stationAt(i) {
    return this.list.find((s) => s.sideTiles.includes(i)) || null;
  }

  // Platforms are flat: drawn with the rails.
  drawFlat(ctx, vis, season) {
    for (const s of this.list) {
      if (s.x < vis.x0 - 3 || s.x > vis.x1 + 3 || s.y < vis.y0 - 3 || s.y > vis.y1 + 3) continue;
      if (s.vertical) {
        const x = (s.x + s.side) * TILE + (s.side > 0 ? 0 : TILE - 9);
        drawPlatform(ctx, x, (s.y - 1) * TILE, TILE * 3, true, s.side > 0 ? 'left' : 'right', season);
        if (s.flowers) drawFlowers(ctx, s.side > 0 ? x + 6 : x, (s.y - 1) * TILE, TILE * 3, true, season);
      } else {
        const y = (s.y + s.side) * TILE + (s.side > 0 ? 0 : TILE - 9);
        drawPlatform(ctx, (s.x - 1) * TILE, y, TILE * 3, false, s.side > 0 ? 'top' : 'bottom', season);
        if (s.flowers) drawFlowers(ctx, (s.x - 1) * TILE, s.side > 0 ? y + 6 : y, TILE * 3, false, season);
      }
    }
  }

  // Where a station's building stands (bottom middle, in world pixels).
  buildingPos(s) {
    if (s.vertical) return { bx: (s.x + s.side * 3) * TILE + 8, by: (s.y + 1) * TILE + 12 };
    return { bx: s.x * TILE + 8, by: (s.y + (s.side > 0 ? 3 : -2)) * TILE + TILE - 1 }; // on its plot behind the platform
  }

  // Buildings stand up: added to the depth-sorted list.
  collect(list, vis, season) {
    for (const s of this.list) {
      if (s.x < vis.x0 - 3 || s.x > vis.x1 + 3 || s.y < vis.y0 - 3 || s.y > vis.y1 + 4) continue;
      const spr = stationSprite(s.style, season);
      const { bx, by } = this.buildingPos(s);
      list.push({ y: by, draw: (ctx) => { ctx.drawImage(spr.canvas, bx - spr.ax, by - spr.ay); this.game.growth?.drawBuilding(ctx, s, bx, by, spr); } });
    }
  }
}
