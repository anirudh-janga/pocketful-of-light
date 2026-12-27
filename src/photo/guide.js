import { CARGO } from '../fun/cargo.js';
import { carDef } from '../art/trainart.js';

// The field guide: everything worth photographing. Each entry remembers your
// best stars. Its total, plus rewards from assignments, is your renown.
export const GUIDE = [
  { shelf: 'Trains', items: [
    ...['tank', 'express', 'diesel', 'railcar'].map((e) => ({ id: `engine:${e}`, name: `${carDef(e).name} ${{ tank: 'tank engine', express: 'express engine', diesel: 'diesel', railcar: 'railcar' }[e]}` })),
    ...Object.entries(CARGO).map(([k, c]) => ({ id: `cargo:${k}`, name: `${c.name} train`, hint: 'loaded' })),
  ] },
  { shelf: 'Places', items: [
    { id: 'bridge', name: 'Over a bridge' }, { id: 'tunnel', name: 'A tunnel mouth' }, { id: 'sea', name: 'By the sea' }, { id: 'lake', name: 'By a lake or river' },
    { id: 'peaks', name: 'Mountains' }, { id: 'woods', name: 'In the woods' }, { id: 'farm', name: 'Farmland' }, { id: 'town', name: 'Through a town' }, { id: 'crowd', name: 'A busy platform' }, { id: 'industry', name: 'Industry' },
  ] },
  { shelf: 'Moments', items: [
    { id: 'meet', name: 'Two trains together' }, { id: 'golden', name: 'Golden hour', hint: 'dawn or dusk' }, { id: 'night', name: 'At night' }, { id: 'rain', name: 'In the rain' }, { id: 'snow', name: 'In falling snow' }, { id: 'festival', name: 'A festival in town' },
  ] },
  { shelf: 'Rare trains', items: [
    { id: 'special:gold', name: 'The Golden Arrow' }, { id: 'special:royal', name: 'The Royal Train' }, { id: 'special:aurora', name: 'The Aurora' },
  ] },
];
export const ENTRIES = GUIDE.flatMap((s) => s.items);

// What renown brings: films for the camera, and rare trains on the lines.
export const REWARDS = [
  { at: 20, film: 'sepia', what: 'Sepia film' },
  { at: 36, train: 'gold', what: 'The Golden Arrow enters service', name: 'The Golden Arrow' },
  { at: 54, film: 'noir', what: 'Black and white film' },
  { at: 72, train: 'royal', what: 'The Royal Train enters service', name: 'The Royal Train' },
  { at: 90, film: 'dream', what: 'Dream film' },
  { at: 110, train: 'aurora', what: 'The Aurora enters service', name: 'The Aurora' },
];

// ---- assignments ----
const WHERE = {
  bridge: 'crossing a bridge', tunnel: 'at a tunnel mouth', sea: 'by the sea', lake: 'beside a lake or river', peaks: 'among the mountains', crowd: 'at a busy platform', industry: 'at an industry', farm: 'passing farmland', town: 'in a town', woods: 'in the woods',
};
const WHEN = { golden: 'at golden hour', night: 'at night', rain: 'in the rain', snow: 'in falling snow', meet: 'passing another train' };
const SUBJECT = {
  'engine:tank': 'a Bramble tank engine', 'engine:express': 'a Kingfisher express engine', 'engine:diesel': 'an Otter diesel', 'engine:railcar': 'a Dragonfly railcar',
  ...Object.fromEntries(Object.entries(CARGO).map(([k, c]) => [`cargo:${k}`, `a loaded ${c.name.toLowerCase()} train`])),
};

export class Guide {
  constructor(game) {
    this.game = game;
    const o = game.save?.guide || {};
    this.best = o.best || {}; // entry id -> stars
    this.bonus = o.bonus || 0;
    this.taken = o.taken || 0;
    this.jobs = (o.jobs || []).filter((j) => SUBJECT[j.what] && (WHERE[j.with] || WHEN[j.with]));
    this.survey();
    for (const r of REWARDS) if (r.train && this.renown >= r.at) this.special(r);
    this.fill();
  }

  get renown() { return this.bonus + Object.values(this.best).reduce((a, b) => a + b, 0); }
  has(film) { return this.renown >= REWARDS.find((r) => r.film === film).at; }

  // Where on each line the pretty places are: [{ tag, line, at px }].
  survey() {
    const g = this.game;
    this.spots = [];
    for (const L of g.railway.lines) {
      const add = (tag, at) => this.spots.push({ tag, line: L, at });
      let last = {};
      for (let k = 0; k < L.tiles.length; k += 4) {
        const l = g.landmarks.at.get(L.tiles[k]);
        const tag = l && (l.kind === 'viaduct' ? 'bridge' : 'tunnel'), i = L.tiles[k], w = g.world;
        if (tag && last[tag] !== l) { last[tag] = l; add(tag, L.start[k]); }
        if (w.seaDist[i] < 7 && w.seaDist[i] && k - (last.sea ?? -99) > 90) { last.sea = k; add('sea', L.start[k]); }
      }
      for (const s of L.stops) add(s.st.industry ? 'industry' : 'crowd', s.at);
    }
  }

  // A rare train takes over from an ordinary express.
  special(r) {
    const list = this.game.trains.list;
    if (list.some((t) => t.special === r.name)) return null;
    const t = list.filter((q) => q.kind === 'express' && !q.special).sort((a, b) => b.line.length - a.line.length)[r.at % 5];
    t.special = r.name;
    t.name = r.name;
    this.game.trains.paint(t, r.train);
    return t;
  }

  // ---- a new picture ----
  // Records it and returns what it achieved.
  record(view, verdict) {
    const before = this.renown, fresh = [], better = [], jobs = [];
    this.taken++;
    if (view.main) {
      for (const e of ENTRIES) {
        if (!view.tags.has(e.id)) continue;
        const had = this.best[e.id] || 0;
        if (verdict.stars <= had) continue;
        this.best[e.id] = verdict.stars;
        (had ? better : fresh).push(e.name);
      }
      for (const j of [...this.jobs]) {
        if (!view.tags.has(j.what) || !view.tags.has(j.with) || verdict.stars < j.stars) continue;
        this.jobs = this.jobs.filter((q) => q !== j);
        this.bonus += j.pay;
        jobs.push(j);
      }
    }
    this.fill();
    const now = this.renown, won = REWARDS.filter((r) => r.at > before && r.at <= now);
    for (const r of won) if (r.train) this.special(r);
    return { fresh, better, jobs, won, gained: now - before };
  }

  // Three requests from the Valley Gazette, each one possible on some line.
  fill() {
    const g = this.game;
    for (let k = 0; k < 60 && this.jobs.length < 3; k++) {
      const spot = this.spots[Math.floor(Math.random() * this.spots.length)];
      const on = g.trains.list.filter((t) => t.line === spot.line && !t.special);
      const t = on[Math.floor(Math.random() * on.length)];
      const what = t.haul ? `cargo:${t.haul}` : `engine:${t.engine}`;
      if (spot.tag === 'industry' && !t.haul) continue;
      const timed = Math.random() < 0.3 && this.taken > 4, whens = Object.keys(WHEN);
      const tag = timed ? whens[Math.floor(Math.random() * whens.length)] : spot.tag;
      if (this.jobs.some((j) => j.what === what || j.with === tag)) continue;
      const stars = this.taken < 5 ? 2 : Math.random() < 0.3 ? 4 : 3;
      this.jobs.push({ what, with: tag, stars, pay: stars });
    }
  }

  text(j) { const s = `${SUBJECT[j.what]} ${WHERE[j.with] || WHEN[j.with]}`; return s[0].toUpperCase() + s.slice(1); }

  // The train that will soonest make this picture possible.
  lead(j) {
    let best = null, bd = Infinity;
    const spots = this.spots.filter((s) => s.tag === j.with), [kind, id] = j.what.split(':');
    for (const t of this.game.trains.list) {
      if (kind === 'engine' ? t.engine !== id : t.haul !== id) continue;
      for (const s of spots.length ? spots : [{ line: t.line, at: t.pos }]) {
        if (s.line !== t.line) continue;
        const d = (s.at - t.pos + t.line.length) % t.line.length + (kind === 'cargo' && !t.load && j.with !== 'industry' ? 4000 : 0);
        if (d < bd) { bd = d; best = t; }
      }
    }
    return best;
  }

  serialize() { return { best: this.best, bonus: this.bonus, taken: this.taken, jobs: this.jobs }; }
}
