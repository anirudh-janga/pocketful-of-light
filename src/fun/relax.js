import { TILE } from '../world/world.js';

// Relax mode: the game takes the camera. It drifts from train to train,
// lingering where something lovely is happening (a bridge, a tunnel mouth,
// a busy station, two trains passing), eases the zoom in and out, and hides
// the interface. Any touch hands control back.
export class Relax {
  constructor(game) {
    this.game = game;
    this.on = false;
    this.t = 0;
    this.shot = 0;
  }

  toggle(on = !this.on) {
    const g = this.game;
    this.on = on;
    document.body.classList.toggle('relax', on);
    g.ui.showPanel(null);
    if (on) {
      g.setTool('hand');
      this.t = 0;
      g.ui.toast('Relax mode · touch anywhere to take over', 2500);
    } else {
      g.ride(null);
    }
  }

  // How good a shot a train makes right now.
  score(t) {
    const g = this.game, tr = g.track;
    let s = Math.random() * 2;
    const head = g.trains.along(t, 0, {});
    for (let d = 0; d < 192; d += 16) {
      const i = g.trains.along(t, d, {}).tile;
      if (tr.isBridge(i)) s += 0.6;
      if (tr.isTunnel(i)) s -= 0.4;
    }
    if (t.next !== undefined && t.stops.length) {
      const st = t.stops[t.next].st;
      if (Math.hypot(st.x - head.x / TILE, st.y - head.y / TILE) < 8) s += 1.5;
    }
    if (g.trains.within(head.x - 60, head.y - 60, head.x + 60, head.y + 60).length > 1) s += 2;
    if (t === g.follow) s -= 5; // move on to something new
    return s;
  }

  // The best train to look at, or the best near a point on the map.
  best(near) {
    let best = null, bs = -Infinity;
    for (const t of this.game.trains.list) {
      let q = this.score(t);
      if (near) { const P = this.game.trains.along(t, 0, {}); q -= Math.hypot(P.x - near.x, P.y - near.y) / (TILE * 12); }
      if (q > bs) { bs = q; best = t; }
    }
    return best;
  }

  update(dt) {
    if (!this.on) return;
    const g = this.game, v = g.view;
    if ((this.t -= dt) > 0) return;
    this.t = 11 + Math.random() * 6;
    const zooms = [2, 3, 3, 4];
    const s = zooms[this.shot++ % zooms.length];
    g.ride(this.best());
    v.zoomTo = { s, sx: innerWidth / 2, sy: innerHeight / 2, rate: 0.8 };
  }
}
