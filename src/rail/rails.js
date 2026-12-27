import { TILE, W, isWater } from '../world/world.js';
import { trackTile, trackShadow, pier } from './trackart.js';
import { C } from '../art/palette.js';
import { Pix } from '../art/pixel.js';

// Draws the rails: in the valley, with their bridges, viaducts and tunnel
// mouths, and as lines on the map.
export class Rails {
  constructor(game) {
    this.game = game;
    this.track = game.track;
    this.world = game.world;
  }

  // Rails under trains and trees, over the ground.
  draw(ctx, vis, season) {
    const tr = this.track;
        // shadows first, then piers, then the rails over them
    for (let y = vis.y0; y <= vis.y1; y++) {
      for (let x = vis.x0; x <= vis.x1; x++) {
        const i = y * W + x;
        if ((!tr.pairs[i] && !tr.stubs[i]) || tr.isTunnel(i)) continue;
        const bridge = tr.isBridge(i);
        const via = this.game.landmarks?.viaduct.has(i);
        if (via) { ctx.drawImage(pier(), x * TILE, y * TILE + 6); continue; }
        ctx.drawImage(trackShadow(tr.pairs[i], tr.stubs[i], bridge), x * TILE + (bridge ? 2 : 0), y * TILE + (bridge ? 5 : 2));
        if (bridge && (x + y) % 2 === 0) ctx.drawImage(pier(), x * TILE, y * TILE + 6);
      }
    }
    for (let y = vis.y0; y <= vis.y1; y++) {
      for (let x = vis.x0; x <= vis.x1; x++) {
        const i = y * W + x;
        if (!tr.pairs[i] && !tr.stubs[i]) continue;
        if (tr.isTunnel(i)) { this.drawTunnel(ctx, x, y, i); continue; }
        const bridge = tr.isBridge(i);
        ctx.drawImage(trackTile(tr.pairs[i], tr.stubs[i], bridge, season), x * TILE, y * TILE);
        if (bridge) { if (this.game.landmarks?.viaduct.has(i)) this.parapet(ctx, x, y, tr.pairs[i]); else this.truss(ctx, x, y, tr.pairs[i]); }
      }
    }
  }

  // A stone viaduct's parapets: light dressed stone with coping.
  parapet(ctx, x, y, pairs) {
    const X = x * TILE, Y = y * TILE;
    ctx.fillStyle = C.st3;
    if (pairs === 16) { ctx.fillRect(X, Y, TILE, 2); ctx.fillRect(X, Y + 14, TILE, 2); ctx.fillStyle = C.st1; for (let k = 0; k < TILE; k += 4) { ctx.fillRect(X + k, Y + 1, 1, 1); ctx.fillRect(X + k + 2, Y + 15, 1, 1); } }
    else if (pairs === 2) { ctx.fillRect(X, Y, 2, TILE); ctx.fillRect(X + 14, Y, 2, TILE); ctx.fillStyle = C.st1; for (let k = 0; k < TILE; k += 4) { ctx.fillRect(X + 1, Y + k, 1, 1); ctx.fillRect(X + 15, Y + k + 2, 1, 1); } }
  }

  // A red iron lattice along a bridge's sides, the far one rising above the deck.
  truss(ctx, x, y, pairs) {
    const ew = pairs === 16, ns = pairs === 2;
    if (!ew && !ns) return;
    const X = x * TILE, Y = y * TILE;
    ctx.fillStyle = '#8a2a24';
    if (ew) {
      for (const [top, h] of [[Y - 3, 5], [Y + 14, 3]]) {
        ctx.fillRect(X, top, TILE, 1);
        ctx.fillRect(X, top + h - 1, TILE, 1);
        for (let k = 0; k < TILE; k++) { const t = (k % 8) / 7, yy = Math.round(top + (k % 16 < 8 ? t : 1 - t) * (h - 1)); ctx.fillRect(X + k, yy, 1, 1); }
      }
      ctx.fillStyle = '#c8473a';
      ctx.fillRect(X, Y - 3, TILE, 1);
    } else {
      for (const left of [X + 1, X + 13]) {
        ctx.fillRect(left, Y, 1, TILE); ctx.fillRect(left + 1, Y, 1, TILE);
        for (let k = 0; k < TILE; k += 4) ctx.fillRect(left - 1, Y + k, 4, 1);
      }
      ctx.fillStyle = '#c8473a';
      ctx.fillRect(X + 1, Y, 1, TILE); ctx.fillRect(X + 13, Y, 1, TILE);
    }
  }

  // Underground the rails are hidden; where they meet open ground a stone
  // portal opens in the hillside.
  drawTunnel(ctx, x, y, i) {
    const tr = this.track, used = tr.edges(i);
    for (let e = 0; e < 4; e++) {
      if (!(used & (1 << e))) continue;
      const nx = x + [0, 1, 0, -1][e], ny = y + [-1, 0, 1, 0][e];
      if (!this.world.inside(nx, ny) || tr.isTunnel(ny * W + nx)) continue;
      ctx.drawImage(portal(e), x * TILE, y * TILE);
    }
  }

  // On the zoomed-out map: one stroke for every line.
  drawMap(ctx, view) {
    if (!this.paths) {
      this.paths = this.game.railway.lines.map((L) => {
        const p = new Path2D();
        for (let k = 0; k <= L.tiles.length; k++) {
          const i = L.tiles[k % L.tiles.length], x = (i % W) * TILE + 8, y = ((i / W) | 0) * TILE + 8;
          if (k) p.lineTo(x, y); else p.moveTo(x, y);
        }
        return p;
      });
    }
    ctx.lineJoin = 'round';
    for (const [col, px] of [['#fff1c9', 6], [C.wood0, 3]]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(TILE, (px * view.dpr) / view.scale / 1.5);
      for (const p of this.paths) ctx.stroke(p);
    }
  }
}

// A stone arch with a dark mouth, facing out of edge e (0 N, 1 E, 2 S, 3 W).
const portals = [];
function portal(e) {
  if (portals[e]) return portals[e];
  const p = new Pix(16, 16);
  // build facing south (track leaves through the bottom edge), then rotate
  const src = new Pix(16, 16);
  for (let y = 6; y < 16; y++) for (let x = 2; x < 14; x++) {
    const ring = x < 4 || x > 11 || y < 8;
    if (ring) src.set(x, y, (x + y) % 3 === 0 ? C.st1 : (y === 6 ? C.st4 : C.st3));
    else src.set(x, y, y < 10 ? C.ink : '#2a2630');
  }
  for (let x = 2; x < 14; x++) src.set(x, 6, C.st4);
  src.set(7, 6, C.st0); src.set(8, 6, C.st0); // keystone
  for (let y = 10; y < 16; y++) { src.set(5, y, C.st0); src.set(10, y, C.st0); } // rails into the dark
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = src.get(x, y);
    if (!v) continue;
    // rotate so the mouth faces edge e
    const [tx, ty] = e === 2 ? [x, y] : e === 0 ? [15 - x, 15 - y] : e === 1 ? [y, 15 - x] : [15 - y, x];
    p.data[ty * 16 + tx] = v;
  }
  portals[e] = p.canvas();
  return portals[e];
}
