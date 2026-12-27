import { TILE, W, H } from '../world/world.js';
import { Pix } from '../art/pixel.js';
import { C } from '../art/palette.js';

// Industries beside the line: sawmills, mines, fisheries, dairies, granaries
// and works. Freight trains load there (you can see the cargo in the wagons)
// and carry it to the towns.

export const CARGO = {
  timber: { name: 'Timber', vis: 'logs', made: 'Sawmill' },
  coal: { name: 'Coal', vis: 'coal', made: 'Coal mine' },
  grain: { name: 'Grain', vis: 'hay', made: 'Granary' },
  fish: { name: 'Fish', vis: 'fish', made: 'Fishery' },
  milk: { name: 'Milk', vis: 'milk', made: 'Dairy' },
  goods: { name: 'Goods', vis: 'crates', made: 'Works' },
};

// ---- little pixel icons for each cargo (12 x 12) ----
const icons = {};
export function cargoIcon(type) {
  if (icons[type]) return icons[type];
  const p = new Pix(12, 12);
  if (type === 'timber') {
    for (const [y, x0] of [[3, 1], [6, 2], [9, 1]]) {
      p.rect(x0, y - 1, 9, 3, C.wood2); p.hline(x0, x0 + 8, y - 1, C.wood3);
      p.rect(x0 + 8, y - 1, 2, 3, C.wood4); p.set(x0 + 9, y, C.wood2);
    }
  } else if (type === 'coal') {
    for (const [x, y, r] of [[4, 7, 3], [8, 6, 3], [6, 3, 2.5]]) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= r * r) p.set(x + i, y + j, (i + j) < -1 ? '#6a6775' : C.ink);
  } else if (type === 'grain') {
    for (let x = 3; x <= 8; x++) for (let y = 1; y <= 6; y++) if ((x + y) % 2 === 0) p.set(x, y, y < 3 ? C.y3 : C.y2);
    p.rect(4, 6, 4, 2, C.o1); p.vline(5, 7, 11, C.y1); p.vline(6, 7, 11, C.y2); p.vline(4, 8, 11, C.y1); p.vline(7, 8, 11, C.y2);
  } else if (type === 'fish') {
    for (let x = 1; x <= 8; x++) { const h = Math.round(Math.sin(((x - 1) / 7) * Math.PI) * 3); for (let y = 6 - h; y <= 6 + h; y++) p.set(x, y, y < 6 ? '#bcd3e6' : '#7fa3c4'); }
    p.set(3, 5, C.ink); p.rect(9, 4, 2, 5, '#7fa3c4'); p.set(10, 3, '#7fa3c4'); p.set(10, 9, '#7fa3c4');
  } else if (type === 'goods') {
    for (const [x, y] of [[1, 5], [6, 5], [3, 1]]) { p.rect(x, y, 5, 5, C.wood3); p.hline(x, x + 4, y, C.wood4); p.set(x + 2, y + 2, C.wood1); p.vline(x + 4, y, y + 4, C.wood2); }
  } else if (type === 'milk') {
    p.rect(3, 3, 6, 8, '#f4f1ea'); p.rect(4, 1, 4, 2, '#d8d4cc'); p.vline(8, 3, 10, '#c9c4bb'); p.hline(3, 8, 6, '#9fb9d3');
  }
  p.outline(C.ink);
  icons[type] = p.canvas();
  return icons[type];
}

// ---- industry buildings (40 x 34, anchored at the bottom middle) ----
const bld = {};
function industrySprite(type, winter) {
  const key = type + winter;
  if (bld[key]) return bld[key];
  const p = new Pix(40, 34);
  const roofSnow = (x0, x1, y) => { if (winter) p.hline(x0, x1, y, C.snow3); };
  if (type === 'timber') {
    // timber shed with a big saw and a stack of logs
    p.rect(4, 14, 22, 16, C.wood2); for (let x = 5; x < 26; x += 3) p.vline(x, 14, 29, C.wood1);
    for (let k = 0; k < 8; k++) p.hline(2 + k, 27 - k, 13 - k, k % 2 ? C.r1 : C.r2);
    roofSnow(9, 20, 6);
    p.rect(12, 20, 6, 10, C.ink2);
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 6) p.set(32 + x, 18 + y, d > 5 ? C.st1 : d < 1.5 ? C.st0 : C.st3); }
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; p.set(32 + Math.round(Math.cos(a) * 6.6), 18 + Math.round(Math.sin(a) * 6.6), C.st4); }
    for (const [y, x0] of [[30, 26], [27, 27], [30, 32]]) { p.rect(x0, y, 7, 3, C.wood2); p.hline(x0, x0 + 6, y, C.wood3); p.rect(x0 + 6, y, 1, 3, C.wood4); }
  } else if (type === 'coal') {
    // a rocky hillside with a timbered mouth, a headframe and a loaded cart
    for (let y = 8; y < 32; y++) for (let x = 0; x < 40; x++) { const top = 8 + Math.abs(x - 18) * 0.7 + Math.sin(x * 0.9) * 1.5; if (y >= top) p.set(x, y, (x * 7 + y * 3) % 11 < 2 ? C.st3 : y - top < 2 ? C.st3 : C.st2); }
    if (winter) for (let x = 6; x < 32; x++) p.set(x, Math.round(8 + Math.abs(x - 18) * 0.7 + Math.sin(x * 0.9) * 1.5), C.snow3);
    p.rect(12, 18, 12, 14, C.ink); p.rect(13, 19, 10, 13, '#1c1416');
    p.vline(11, 17, 31, C.wood1); p.vline(24, 17, 31, C.wood1); p.hline(11, 24, 17, C.wood2);
    p.vline(16, 26, 31, C.st1); p.vline(20, 26, 31, C.st1);
    p.rect(28, 25, 8, 5, C.st0); p.rect(29, 23, 6, 2, C.ink); p.set(30, 22, '#55525f'); p.set(33, 22, '#55525f');
    p.set(29, 30, C.ink); p.set(34, 30, C.ink);
    p.vline(30, 4, 21, C.wood1); p.vline(36, 4, 21, C.wood1); p.hline(30, 36, 4, C.wood2); p.hline(30, 36, 12, C.wood1);
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, y) <= 2.3) p.set(33 + x, 4 + y, Math.hypot(x, y) > 1.4 ? C.st0 : C.st3);
  } else if (type === 'grain') {
    // a tall round silo, a granary barn and sacks
    p.rect(22, 6, 12, 25, C.st3); p.vline(22, 6, 30, C.st2); p.vline(33, 6, 30, C.st1);
    for (let y = 9; y < 30; y += 4) p.hline(22, 33, y, C.st2);
    for (let x = -6; x <= 6; x++) for (let y = -5; y <= 0; y++) if (x * x / 36 + y * y / 25 <= 1) p.set(28 + x, 6 + y, winter ? C.snow3 : y < -3 ? C.r3 : C.r2);
    p.rect(2, 17, 18, 14, C.y1); for (let x = 3; x < 20; x += 3) p.vline(x, 17, 30, C.o1);
    for (let k = 0; k < 7; k++) p.hline(1 + k, 20 - k, 16 - k, k % 2 ? C.r1 : C.r2);
    roofSnow(6, 15, 10);
    p.rect(8, 23, 6, 8, C.wood0);
    for (const x of [4, 15, 35]) { p.rect(x, 28, 4, 4, '#e6d3a3'); p.hline(x, x + 3, 28, '#c9b07a'); }
  } else if (type === 'fish') {
    // a fish hut on stilts, a blue roof, drying nets and barrels
    p.rect(6, 12, 20, 13, C.wood2); for (let x = 7; x < 26; x += 3) p.vline(x, 12, 24, C.wood1);
    for (let k = 0; k < 7; k++) p.hline(4 + k, 27 - k, 11 - k, k % 2 ? '#3b5f8c' : '#5f84d6');
    roofSnow(10, 21, 5);
    p.rect(13, 17, 5, 8, C.ink2); p.rect(20, 15, 3, 3, '#a6d4f2');
    for (const x of [7, 15, 24]) p.vline(x, 25, 32, C.wood0);
    p.hline(5, 26, 25, C.wood1);
    for (let y = 14; y < 28; y++) for (let x = 29; x < 38; x++) if ((x + y) % 3 === 0 || (x - y) % 3 === 0) p.set(x, y, '#8a7a5c');
    p.vline(28, 12, 29, C.wood1); p.vline(38, 12, 29, C.wood1);
    for (const x of [1, 30]) { p.rect(x, 28, 4, 4, C.wood2); p.hline(x, x + 3, 29, C.st1); }
  } else if (type === 'goods') {
    // a brick works with a sawtooth roof and a tall chimney
    p.rect(2, 14, 30, 17, C.r1);
    for (let y = 15; y < 31; y += 3) for (let x = 2 + (y % 2) * 2; x < 32; x += 4) p.set(x, y, C.r0);
    for (let k = 0; k < 3; k++) for (let j = 0; j < 6; j++) { p.hline(2 + k * 10, 2 + k * 10 + j, 13 - j, C.st1); p.vline(2 + k * 10 + 6, 8, 13, '#a6d4f2'); }
    if (winter) for (let k = 0; k < 3; k++) p.hline(2 + k * 10, 6 + k * 10, 10, C.snow3);
    for (const x of [6, 16, 26]) p.rect(x, 20, 4, 5, '#f7d77a');
    p.rect(13, 25, 6, 6, C.wood0);
    p.rect(33, 2, 5, 29, C.r0); p.hline(32, 38, 2, C.ink2); p.vline(33, 2, 30, C.r1);
  } else if (type === 'milk') {
    // a cream dairy with a blue roof, churns and a spotted cow
    p.rect(4, 13, 22, 17, '#efe6cf'); p.vline(4, 13, 29, '#d3c8ad');
    for (let k = 0; k < 8; k++) p.hline(2 + k, 27 - k, 12 - k, k % 2 ? '#3b5f8c' : '#5f84d6');
    roofSnow(9, 20, 5);
    p.rect(12, 20, 6, 10, C.r1); p.hline(12, 17, 24, C.r2);
    p.rect(6, 16, 4, 3, '#a6d4f2'); p.rect(20, 16, 4, 3, '#a6d4f2');
    for (const x of [28, 32]) { p.rect(x, 25, 3, 6, '#f4f1ea'); p.rect(x, 24, 3, 1, '#c9c4bb'); }
    if (!winter) { p.rect(26, 17, 10, 5, '#f7f4ee'); p.rect(35, 15, 3, 4, '#f7f4ee'); p.rect(28, 17, 3, 3, C.ink); p.rect(32, 19, 2, 2, C.ink); for (const x of [27, 29, 32, 34]) p.vline(x, 22, 24, '#d3c8ad'); }
  }
  p.outline(C.ink);
  bld[key] = { canvas: p.canvas(), ax: 20, ay: 33 };
  return bld[key];
}

export class Cargo {
  constructor(game, sites) {
    this.game = game;
    this.at = new Int16Array(W * H); // industry tiles: index + 1
    this.tick = 0;
    this.list = sites.map(([type, x, y, town], id) => {
      for (let dy = 0; dy < 2; dy++) for (let dx = -1; dx <= 1; dx++) {
        const i = (y + dy) * W + x + dx;
        this.at[i] = id + 1;
        game.world.objKind[i] = 0;
      }
      return { id, type, x, y, name: `${game.world.towns[town].name} ${CARGO[type].made}`, stock: 1 + (id % 3) };
    });
  }

  // Stock piles up beside each industry until a train takes it away.
  update(dt) {
    if ((this.tick -= dt) > 0) return;
    this.tick = 10;
    for (const q of this.list) q.stock = Math.min(3, q.stock + 1);
  }

  // ---- drawing ----
  collect(list, vis, season) {
    const winter = season === 'winter', g = this.game, time = g.time;
    for (const q of this.list) {
      if (q.x < vis.x0 - 3 || q.x > vis.x1 + 3 || q.y < vis.y0 - 3 || q.y > vis.y1 + 3) continue;
      const s = industrySprite(q.type, winter), bx = q.x * TILE + 8, by = (q.y + 2) * TILE;
      list.push({ y: by, draw: (ctx) => {
        ctx.drawImage(s.canvas, bx - s.ax, by - s.ay);
        // stock piled up beside it, waiting for the train
        for (let k = 0; k < q.stock; k++) ctx.drawImage(cargoIcon(q.type), bx + 12 + (k % 2) * 9, by - 12 - Math.floor(k / 2) * 8 - (k % 2) * 3);
        // smoke and steam
        {
          ctx.fillStyle = q.type === 'coal' || q.type === 'goods' ? '#8a8794' : '#e8e4ec';
          const cx = bx + (q.type === 'goods' ? 15 : q.type === 'coal' ? 13 : 0), cy = by - (q.type === 'goods' ? 34 : 30);
          for (let k = 0; k < 4; k++) {
            const p = (time * 0.35 + k / 4) % 1;
            ctx.globalAlpha = 0.75 * (1 - p);
            const r = 2 + p * 5;
            ctx.fillRect(Math.round(cx + Math.sin(time + k) * 2 + p * 10 - r / 2), Math.round(cy - p * 26 - r / 2), Math.round(r), Math.round(r));
          }
          ctx.globalAlpha = 1;
        }
        // a little sign with what it makes
        ctx.fillStyle = C.ink; ctx.fillRect(bx - 21, by - 12, 16, 15);
        ctx.fillStyle = '#f6ecd2'; ctx.fillRect(bx - 20, by - 11, 14, 13);
        ctx.drawImage(cargoIcon(q.type), bx - 19, by - 10);
      } });
    }
    if (this.sparkle && time - this.sparkle.t < 2) {
      const sp = this.sparkle, a = time - sp.t;
      list.push({ y: 1e8, draw: (ctx) => {
        ctx.fillStyle = '#fff8d0';
        ctx.globalAlpha = 1 - a / 2;
        for (let k = 0; k < 8; k++) { const an = k * 0.785 + a * 2, r = 4 + a * 14; ctx.fillRect(Math.round(sp.x + Math.cos(an) * r), Math.round(sp.y - 8 + Math.sin(an) * r), 2, 2); }
        ctx.globalAlpha = 1;
      } });
    }
  }

  // On the zoomed-out map: industries and wants as icons.
  drawMap(ctx, view) {
    const s = Math.max(1, 1 / view.scale) * 1.6;
    for (const q of this.list) ctx.drawImage(cargoIcon(q.type), q.x * TILE - 6 * s, q.y * TILE - 6 * s, 12 * s, 12 * s);
  }
}
