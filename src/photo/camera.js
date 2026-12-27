import { el, esc } from '../ui/ui.js';
import { settings } from '../settings.js';
import { CHOICES } from '../ui/settingspanel.js';
import { ZOOMS } from '../engine/view.js';
import { look, judge } from './judge.js';
import { REWARDS } from './guide.js';
import { store } from './store.js';

export const stars = (n) => `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;

// Films: a CSS look for the viewfinder and the same colours for the print
// (Safari can't filter a canvas, so prints are toned pixel by pixel).
const grey = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
const FILMS = {
  colour: { name: 'Colour' },
  sepia: { name: 'Sepia', css: 'sepia(0.85)', tone: (r, g, b) => { const l = grey(r, g, b); return [l * 1.07 + 16, l * 0.93 + 8, l * 0.72]; } },
  noir: { name: 'Black & white', css: 'grayscale(1) contrast(1.2)', tone: (r, g, b) => { const l = (grey(r, g, b) - 128) * 1.2 + 128; return [l, l, l]; } },
  dream: { name: 'Dream', css: 'saturate(1.35) hue-rotate(-12deg) brightness(1.06)', tone: (r, g, b) => { const l = grey(r, g, b); return [(l + (r - l) * 1.35) * 1.06 + 10, (l + (g - l) * 1.25) * 1.04, (l + (b - l) * 1.35) * 1.06 + 8]; } },
};

// Things the viewfinder points out.
const NOTICE = { bridge: 'bridge', tunnel: 'tunnel', meet: 'two trains', crowd: 'busy platform', sea: 'sea', lake: 'water', peaks: 'mountains', industry: 'industry', woods: 'woods', farm: 'farmland', town: 'town', golden: 'golden hour', night: 'night', rain: 'rain', snow: 'snow', festival: 'festival' };

// The viewfinder: a frame over the live valley. Drag and pinch still move the
// view, and while riding a train they compose the shot around it.
export class Camera {
  constructor(game) {
    this.game = game;
    this.on = false;
    this.film = 'colour';
    this.t = 0;
    this.root = el('div', 'finder hidden');
    this.frame = el('div', 'finder-frame', '<b></b><b></b><b></b><b></b>');
    this.says = el('div', 'finder-says');
    this.frame.append(this.says);
    const bar = el('div', 'finder-bar');
    const btn = (cls, title, fn) => { const b = el('button', cls); b.title = title; b.onclick = fn; bar.append(b); return b; };
    this.close = btn('pbtn', 'Put the camera away', () => this.toggle(false));
    this.close.textContent = 'Done';
    this.filmBtn = btn('pbtn', 'Change film', () => this.nextFilm());
    this.shut = btn('shutter', 'Take the picture', () => this.snap());
    this.light = btn('pbtn', 'Choose the light', () => this.cycle('time'));
    this.sky = btn('pbtn', 'Choose the weather', () => this.cycle('weather'));
    this.root.append(this.frame, bar);
    this.flash = el('div', 'flash');
    this.print = el('div', 'print-wrap hidden');
    game.uiRoot.append(this.root, this.flash, this.print);
    addEventListener('keydown', (e) => {
      if (!this.on || e.target.closest?.('input')) return;
      if (e.code === 'Space') { e.preventDefault(); if (this.print.classList.contains('hidden')) this.snap(); }
      if (e.code === 'Escape') { if (this.print.classList.contains('hidden')) this.toggle(false); else this.putAway(); }
    });
  }

  toggle(on = !this.on) {
    const g = this.game, v = g.view;
    this.on = on;
    document.body.classList.toggle('shooting', on);
    this.root.classList.toggle('hidden', !on);
    this.look();
    this.putAway();
    if (!on) return;
    g.ui.showPanel(null);
    g.ui.paper?.classList.remove('show');
    this.labels();
    // a frame about 300 art pixels long holds a whole train
    const r = this.frame.getBoundingClientRect(), want = (Math.max(r.width, r.height) * v.dpr) / 300;
    const s = ZOOMS.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
    v.zoomTo = { s: Math.max(1, s), sx: innerWidth / 2, sy: innerHeight / 2 };
    if (!g.follow) {
      const t = g.trains.within(v.cx - 400, v.cy - 400, v.cx + 400, v.cy + 400)[0];
      if (!t) g.ui.toast('No train here yet: wait for one, or use Ride to find one', 3500);
    }
  }

  nextFilm() {
    const have = Object.keys(FILMS).filter((k) => k === 'colour' || this.game.guide.has(k));
    if (have.length === 1) { this.game.ui.toast(`Sepia film arrives when your renown reaches ${REWARDS[0].at}`, 3000); return; }
    this.film = have[(have.indexOf(this.film) + 1) % have.length];
    this.look();
    this.labels();
  }

  look() { this.game.canvas.style.filter = (this.on && FILMS[this.film].css) || ''; }

  cycle(k) {
    const opts = CHOICES[k].map(([v]) => v);
    settings.set(k, opts[(opts.indexOf(settings.get(k)) + 1) % opts.length]);
    this.labels();
  }

  labels() {
    const say = (k) => CHOICES[k].find(([v]) => v === settings.get(k))[1];
    this.filmBtn.innerHTML = `<small>Film</small>${FILMS[this.film].name}`;
    this.light.innerHTML = `<small>Light</small>${say('time')}`;
    this.sky.innerHTML = `<small>Weather</small>${say('weather')}`;
  }

  // The frame in world pixels.
  box() {
    const r = this.frame.getBoundingClientRect(), v = this.game.view;
    const a = v.toWorld(r.left, r.top), b = v.toWorld(r.right, r.bottom);
    return { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
  }

  update(dt) {
    if (!this.on || (this.t -= dt) > 0) return;
    this.t = 0.25;
    if (this.game.view.scale < 1) { this.says.textContent = 'Zoom in to take a picture'; return; }
    const view = look(this.game, this.box()), seen = [...view.tags].map((q) => NOTICE[q]).filter(Boolean);
    const who = view.main ? `<b>${esc(view.main.t.name)}</b>, ${esc(this.game.trains.describe(view.main.t))}` : 'No train in view';
    this.says.innerHTML = `${who}${seen.length ? ` · ${seen.join(' · ')}` : ''}`;
    // the shutter glows when a request could be met
    const ready = this.game.guide.jobs.some((j) => view.tags.has(j.what) && view.tags.has(j.with));
    this.shut.classList.toggle('ready', ready);
  }

  snap() {
    if (this.game.view.scale < 1) { this.game.ui.toast('Zoom in to take a picture'); return; }
    this.due = true; // taken at the end of this frame, once everything is drawn
  }

  // Called when the frame is painted: copy what is in the viewfinder, one
  // pixel of the picture for each pixel of the art.
  expose(ctx, v) {
    if (!this.due) return;
    this.due = false;
    const g = this.game, box = this.box(), r = this.frame.getBoundingClientRect();
    const c = document.createElement('canvas');
    c.width = Math.round(box.x1 - box.x0);
    c.height = Math.round(box.y1 - box.y0);
    const p = c.getContext('2d');
    p.imageSmoothingEnabled = false;
    p.drawImage(v.canvas, r.left * v.dpr, r.top * v.dpr, r.width * v.dpr, r.height * v.dpr, 0, 0, c.width, c.height);
    const tone = FILMS[this.film].tone;
    if (tone) {
      const img = p.getImageData(0, 0, c.width, c.height), d = img.data;
      for (let k = 0; k < d.length; k += 4) { const q = tone(d[k], d[k + 1], d[k + 2]); d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; }
      p.putImageData(img, 0, 0);
    }
    const view = look(g, box), verdict = judge(view), news = g.guide.record(view, verdict);
    const caption = view.main ? `${view.main.t.name} ${view.place}` : `A quiet view ${view.place}`;
    const photo = { id: Date.now(), url: c.toDataURL('image/png'), caption, stars: verdict.stars, points: verdict.points, season: g.season, when: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) };
    g.audio?.shutter();
    this.flash.classList.remove('go'); void this.flash.offsetWidth; this.flash.classList.add('go');
    this.show(photo, verdict, news, view);
    // a good picture brings visitors to the nearest station
    if (view.main && view.station && verdict.stars >= 3) g.growth.visit(view.station, verdict.stars - 1);
    if (news.jobs.length || news.won.length) setTimeout(() => g.audio?.fanfare(), 350);
    g.ui.setRenown(g.guide.renown);
    g.ui.setJobs(g.guide.jobs.length);
    g.persist();
  }

  // The print slides out with its marks.
  show(photo, verdict, news, view) {
    const g = this.game, card = el('div', 'print frame scroll');
    const pic = el('div', 'paper');
    const img = el('img'); img.src = photo.url; img.alt = photo.caption; img.draggable = false;
    pic.append(img, el('div', 'cap', esc(photo.caption)));
    const side = el('div', 'verdict');
    side.append(el('div', 'big', stars(verdict.stars)));
    for (const j of news.jobs) side.append(el('p', 'won', `Assignment done: ${esc(g.guide.text(j))} (+${j.pay} renown)`));
    for (const r of news.won) side.append(el('p', 'won', `New: ${r.what}!`));
    if (news.fresh.length) side.append(el('p', 'won', `New in your field guide: ${news.fresh.join(', ')}`));
    else if (news.better.length) side.append(el('p', '', `Your best yet: ${news.better.join(', ')}`));
    side.append(el('ul', '', verdict.marks.map(([n, t]) => `<li><span>${t}</span><b>+${n}</b></li>`).join('')));
    side.append(el('p', 'muted', verdict.tip));
    if (view.main && view.station && verdict.stars >= 3) side.append(el('p', '', `Visitors are on their way to ${esc(view.station.name)}.`));
    const row = el('div', 'row end');
    const no = el('button', 'pbtn', 'Throw away'), yes = el('button', 'pbtn on', 'Keep it');
    no.onclick = () => this.putAway();
    yes.onclick = async () => {
      yes.disabled = true;
      try {
        await store.put(photo);
        g.ui.toast((await store.lasting()) ? 'Added to your album' : 'Added to your album until you close this page: this browser won’t store photos');
      } catch { g.ui.toast('There was no room to store that photo: throw away a few old ones and try again', 4000); yes.disabled = false; return; }
      this.putAway();
    };
    row.append(no, yes);
    side.append(row);
    card.append(pic, side);
    this.print.innerHTML = '';
    this.print.append(card);
    this.print.classList.remove('hidden');
  }

  putAway() { this.print.classList.add('hidden'); this.print.innerHTML = ''; }
}

