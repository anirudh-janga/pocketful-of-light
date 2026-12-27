import { World, TILE, W, H, T } from './world/world.js';
import { Ground } from './world/ground.js';
import { WorldRenderer } from './world/render.js';
import { View } from './engine/view.js';
import { Input } from './engine/input.js';
import { UI } from './ui/ui.js';
import { realSeason, isSouthern } from './art/palette.js';
import { load, save } from './save.js';
import { Track } from './rail/track.js';
import { Railway } from './rail/railway.js';
import { Rails } from './rail/rails.js';
import { Stations } from './rail/stations.js';
import { Trains } from './rail/trains.js';
import { DECOR_NAME } from './art/decor.js';
import { trainCard, stationCard } from './ui/cards.js';
import { drawLabels } from './ui/labels.js';
import { Life } from './world/life.js';
import { Audio } from './audio.js';
import { settings } from './settings.js';
import { settingsPanel } from './ui/settingspanel.js';
import { Festivals } from './fun/festivals.js';
import { Cargo } from './fun/cargo.js';
import { Growth } from './fun/growth.js';
import { Relax } from './fun/relax.js';
import { Landmarks } from './fun/landmarks.js';
import { Guide } from './photo/guide.js';
import { Camera } from './photo/camera.js';
import { album, assignments } from './photo/album.js';
import data from './data/railway.json';

// The real calendar drives the valley: the season, the day and the hour.
function calendar(now = new Date()) {
  const season = realSeason(now);
  let startMonth = { spring: 2, summer: 5, autumn: 8, winter: 11 }[season];
  if (isSouthern()) startMonth = (startMonth + 6) % 12;
  let start = new Date(now.getFullYear(), startMonth, 1);
  if (start > now) start = new Date(now.getFullYear() - 1, startMonth, 1);
  let day = Math.floor((now - start) / 86400000) + 1;
  if (day > 92) day = now.getDate(); // a ?season= preview: just show the day of the month
  return { season, day, hh: now.getHours(), mm: now.getMinutes() };
}

export class Game {
  constructor(canvas, uiRoot) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.save = load();
    this.time = 0;
  }

  async init(progress) {
    this.world = await new World().build(progress);
    this.ground = new Ground(this.world);
    this.cal = calendar();
    this.season = this.cal.season;
    this.ground.setSeason(this.season);
    this.renderer = new WorldRenderer(this.world, this.ground);
    // the railway stands ready: track, industries, stations, then trains
    this.track = new Track(this.world);
    this.railway = new Railway(this);
    this.railway.lay();
    this.cargo = new Cargo(this, data.industries);
    this.stations = new Stations(this);
    this.railway.furnish();
    this.growth = new Growth(this);
    this.landmarks = new Landmarks(this);
    this.rails = new Rails(this);
    this.trains = new Trains(this);
    this.guide = new Guide(this);
    this.relax = new Relax(this);
    this.renderer.underlays = [(ctx, vis) => { this.rails.draw(ctx, vis, this.season); this.stations.drawFlat(ctx, vis, this.season); }];
    this.life = new Life(this);
    this.audio = new Audio(this);
    this.trains.whistle = (t) => this.audio.whistle(t);
    this.festivals = new Festivals(this);
    settings.on((k) => {
      if (k === 'season') this._calT = 0;
      if (k === 'weather') this.life._wT = 0;
    });
    this.renderer.extra = [
      { collect: (list, vis) => this.stations.collect(list, vis, this.season) },
      { collect: (list, vis) => this.trains.collect(list, vis, this.season) },
      { collect: (list) => this.life.collect(list) },
      { collect: (list, vis) => this.festivals.collect(list, vis, this.season) },
      { collect: (list, vis) => this.cargo.collect(list, vis, this.season) },
    ];
    this.renderer.mapLayers = [(ctx, view) => { this.rails.drawMap(ctx, view); this.cargo.drawMap(ctx, view); this.trains.drawMap(ctx, view); }];
    this.world.on((ev) => {
      if (ev.type === 'object') this.renderer.overviewDirty = true;
    });
    this.view = new View(this.canvas);
    if (this.save?.camera) Object.assign(this.view, this.save.camera);
    else { this.view.scale = Math.max(2, Math.round(this.view.dpr * 2)); this.ride(this.relax.best()); }
    this.view.clamp();

    this.ui = new UI(this.uiRoot, this);
    this.ui.setTools([
      { id: 'map', icon: 'map', label: 'Map' },
      { id: 'ride', icon: 'train', label: 'Ride' },
      { id: 'camera', icon: 'camera', label: 'Camera' },
      { id: 'album', icon: 'album', label: 'Album' },
    ]);
    this.ui.setRenown(this.guide.renown);
    this.ui.setJobs(this.guide.jobs.length);
    this.camera = new Camera(this);
    if (!this.guide.taken) setTimeout(() => this.ui.headline('Photographer wanted', 'The railway is running and the Gazette needs pictures. Tap Ride to find a train, then Camera to take its portrait.', 9000), 1200);
    const fest = this.festivals.cur;
    if (fest) {
      this.ui.title.querySelector('small').textContent = `a photographer’s valley · ${fest.name}`;
    }

    this.input = new Input(this.canvas, this.view, {
      onTap: (x, y) => this.onTap(x, y),
      onAnyTouch: () => { if (this.relax.on) this.relax.toggle(false); },
      // looking around leaves the train, unless you are framing a picture of it
      onPan: () => { if (!this.camera.on) this.ride(null); },
    });

    setInterval(() => this.persist(), 10000);
    addEventListener('pagehide', () => this.persist());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.persist(); });
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  // Travel with a train (or null to stop). The camera keeps pace with it;
  // dragging in the viewfinder shifts the train within the picture.
  ride(t, tell = false) {
    this.follow = t;
    if (!t) return;
    this.view.glide = null;
    this.view.vel = null;
    this.seat = { ...this.trains.along(t, t.length / 2, {}), ox: 0, oy: 0 };
    if (this.view.scale < 1 || this.seatFar()) {
      // too far to glide: be there
      this.view.scale = Math.max(2, Math.min(this.view.scale, 6));
      if (this.view.scale === 2 && this.view.dpr >= 2) this.view.scale = 4;
      this.view.zoomTo = null;
      this.view.cx = this.seat.x;
      this.view.cy = this.seat.y;
      this.view.clamp();
    }
    if (tell) this.ui.toast(`Riding with ${t.name}, ${this.trains.describe(t)} · ${t.line.name}`, 3000);
  }

  seatFar() { return Math.hypot(this.seat.x - this.view.cx, this.seat.y - this.view.cy) > 900; }

  keepPace(dt) {
    const v = this.view, s = this.seat, P = this.trains.along(this.follow, this.follow.length / 2, {});
    v.cx += P.x - s.x;
    v.cy += P.y - s.y;
    s.x = P.x;
    s.y = P.y;
    const busy = this.input.mode !== 'idle' || v.vel || v.zoomTo;
    if (this.camera.on && busy) { s.ox = v.cx - P.x; s.oy = v.cy - P.y; }
    else {
      const k = 1 - Math.exp(-dt * (this.relax.on ? 1.2 : 3));
      v.cx += (P.x + s.ox - v.cx) * k;
      v.cy += (P.y + s.oy - v.cy) * k;
    }
    v.clamp();
  }

  openBoard() {
    this.audio?.click();
    this.ui.showPanel(assignments(this));
  }

  openSettings() {
    this.audio?.click();
    this.ui.showPanel(settingsPanel(this));
  }

  setTool(id) {
    this.audio?.click();
    if (id === 'camera') { this.camera.toggle(true); return; }
    if (id === 'album') { this.ui.showPanel(album(this), true); return; }
    this.ui.showPanel(null);
    if (id === 'ride') {
      // the next train worth seeing; from the map, one near the middle of it
      this.ride(this.relax.best(this.view.scale < 1 ? { x: this.view.cx, y: this.view.cy } : null), true);
    } else if (id === 'map') {
      if (this.view.scale < 1) { this.view.zoomTo = { s: this.back || 2, sx: innerWidth / 2, sy: innerHeight / 2 }; return; }
      this.back = Math.max(2, Math.round(this.view.scale));
      this.ride(null);
      this.view.zoomTo = { s: 1 / 4, sx: innerWidth / 2, sy: innerHeight / 2 };
    }
  }

  onTap(wx, wy) {
    if (this.camera.on) return;
    const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
    if (this.view.scale >= 1) {
      const t = this.trains.trainAt(wx, wy);
      if (t) { this.ui.showPanel(trainCard(this, t)); return; }
      const st = this.world.inside(tx, ty) && this.stations.stationAt(ty * W + tx);
      if (st) { this.ui.showPanel(stationCard(this, st)); return; }
    }
    this.ride(null);
    this.ui.showPanel(null);
    if (this.view.scale < 1) {
      // tap the map to fly there
      this.view.glide = { x: wx, y: wy };
      this.view.zoomTo = { s: 2, sx: innerWidth / 2, sy: innerHeight / 2 };
      return;
    }
    this.ui.toast(this.describe(tx, ty));
  }

  // A little field guide: what is here, how high or deep it is.
  describe(tx, ty) {
    const w = this.world;
    if (!w.inside(tx, ty)) return 'Open sea';
    const i = ty * W + tx, t = w.tiles[i], m = w.metres(tx, ty);
    const o = w.objectAt(tx, ty);
    const NAMES = { ...DECOR_NAME, cottage: 'Cottage', townhouse: 'Townhouse', shop: 'Shop', church: 'Church', hall: 'Town hall', barn: 'Barn', stall: 'Market stall', well: 'Village well', lamp: 'Street lamp', fence: 'Field fence', haystack: 'Haystack', oak: 'Oak tree', pine: 'Scots pine', maple: 'Maple', birch: 'Silver birch', cherry: 'Wild cherry', apple: 'Apple tree', bush: 'Hazel bush', rock: 'Rock', boulder: 'Glacial boulder', driftwood: 'Driftwood', shell: 'Seashell', stump: 'Old stump' };
    if (this.track.has(i)) {
      const near = w.towns.find((tw) => Math.hypot(tw.x - tx, tw.y - ty) <= tw.R + 2);
      const where = (near ? near.name + ' · ' : '') + (this.track.isTunnel(i) ? `Railway tunnel · under a ${m.toLocaleString()} m mountainside` : this.track.isBridge(i) ? `Railway bridge · water ${-m} m deep` : `Railway · ${m} m above sea level`);
      return where;
    }
    for (const tw of w.towns) if (Math.hypot(tw.x - tx, tw.y - ty) <= tw.R) {
      const what = o ? NAMES[o.kind] : t === T.DIRT ? 'Street' : null;
      return `${what ? what + ' · ' : ''}${tw.name} · ${tw.kind} of ${tw.pop.toLocaleString()} · ${m} m`;
    }
    if (t === T.DEEP || (t === T.WATER && w.ocean[i])) return `Sea · ${-m} m deep`;
    if (t === T.WATER) return `${w.depth[i] <= 2 ? 'River or lake shallows' : 'Lake'} · ${-m} m deep`;
    const land = { [T.SAND]: 'Beach', [T.STONE]: m > 2400 ? 'Snowy summit' : 'Mountainside', [T.FOREST]: 'Woodland', [T.MEADOW]: 'Wildflower meadow', [T.GRASS]: 'Grassland', [T.DIRT]: 'Country road', [T.FIELD]: 'Farmland' }[t] || 'Land';
    return `${o ? NAMES[o.kind] + ' · ' : ''}${land} · ${m.toLocaleString()} m`;
  }

  persist() {
    save({ camera: { cx: this.view.cx, cy: this.view.cy, scale: this.view.scale }, growth: this.growth.serialize(), guide: this.guide.serialize() });
  }

  frame(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    // follow the real calendar (and switch season at midnight if it turns)
    if ((this._calT = (this._calT || 0) - dt) <= 0) {
      this._calT = 10;
      this.cal = calendar();
      this.festivals?.check();
      if (this.cal.season !== this.season) {
        this.season = this.cal.season;
        this.ground.setSeason(this.season);
      }
      // the clock shows the valley's hour (it may be set to always-day or night)
      const hr = this.life ? this.life.hour() : this.cal.hh + this.cal.mm / 60;
      this.ui.setClock(this.cal.season, this.cal.day, Math.floor(hr) % 24, hr === this.cal.hh + this.cal.mm / 60 ? this.cal.mm : Math.round((hr % 1) * 60));
    }
    const v = this.view;
    this.trains.update(dt);
    this.life.update(dt, v);
    this.cargo.update(dt);
    this.relax.update(dt);
    v.step(dt);
    if (this.follow) this.keepPace(dt);
    this.camera.update(dt);
    this.ground.work(this.ready ? 6 : 40);
    const ctx = v.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1f4f7a';
    ctx.fillRect(0, 0, v.w, v.h);
    v.apply();
    ctx.imageSmoothingEnabled = false;
    this.renderer.draw(v, this.time, this.season);
    this.life.drawWorld(ctx, v);
    if (!this.camera.on) drawLabels(this, ctx);
    this.life.drawScreen(ctx, v);
    this.camera.expose(ctx, v);
    requestAnimationFrame((t) => this.frame(t));
  }
}
