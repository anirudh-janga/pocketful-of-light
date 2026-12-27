import { STATION } from './village.js';
import { onPlatform } from './walk.js';
import { Voyage } from './voyage.js';
// Getting down from a train, walking about, and climbing aboard again: the
// thumb stick, the walking keys, and the buttons that offer what you can do from
// where you are. Boats are voyage.js; this only asks it what is on offer.
const $ = (id) => document.getElementById(id), KEYS = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const DOOR = 2.4, PATIENCE = 40; // how near a train you must stand to board it, and how long it will wait for you
const inTime = (s) => (s < 50 ? `${Math.max(5, Math.round(s / 5) * 5)} seconds` : s < 90 ? '1 minute' : `${Math.round(s / 60)} minutes`);
export class Feet {
  // o: { rider, world, trains, place, riding() -> index, board(index), down(), moved(), jump(), away() }
  constructor(o) { this.o = o; this.wish = false; this.sea = new Voyage(o); this.said = ''; this.held = new Set(); this.stick = [0, 0]; o.rider.cars = o.trains.list.flatMap((t) => t.cars); $('act').onclick = (e) => { const k = e.target.dataset.k; if (k) this.list[+k][1](); }; this.thumb($('stick')); this.keys(); }
  // somewhere the thumb stick does something
  get moving() { return this.walking || this.sea.kind === 'row' || this.o.rider.way.id === 'inside'; }
  get walking() { return this.o.rider.way.id === 'walk'; }
  // asked to get down: at once if the train is standing at the platform, or else at the next stop
  ask() { const t = this.train(); if (this.o.trains.here(t)) this.down(); else this.wish = true; }
  train() { return this.o.trains.list[this.o.riding()]; }
  down() { this.wish = false; this.o.rider.walker.alight(); this.o.down(); }
  forget() { for (const t of this.o.trains.list) t.hold = false; this.sea.end(); this.wish = false; this.stick = [0, 0]; this.held.clear(); }
  // the train whose door you are standing at
  door() { const w = this.o.rider.walker; return this.o.trains.list.findIndex((t) => this.o.trains.here(t) && t.cars.some((c) => c.group.visible && Math.abs(c.group.position.y - w.y) < 1.5 && Math.hypot(c.group.position.x - w.x, c.group.position.z - w.z) < DOOR + c.spec.length * 0.3)); }
  update(dt) {
    const { trains, rider, place } = this.o, k = this.keyed(); rider.push = this.moving || rider.indoors ? [this.stick[0] + k[0], this.stick[1] + k[1]] : [0, 0]; for (const t of trains.list) t.hold = false;
    this.sea.update(dt, rider.push); if (this.sea.aboard) { const s = this.sea.shore(); this.show(s ? [[this.sea.kind === 'row' ? 'Step ashore' : 'Go back to the shore', () => { this.sea.land(); this.o.moved(); }]] : []); return; }
    if (this.walking) { const i = this.door(), w = rider.walker; if (i >= 0) { const t = trains.list[i]; this.kept = this.keptFor === i ? this.kept + dt : 0; this.keptFor = i; t.hold = this.kept < PATIENCE; this.show([[`Climb aboard the ${t.name}`, () => this.o.board(i)]]); }
      else if (onPlatform(w.x, w.z) !== null) { const t = trains.list.reduce((a, b) => (trains.calls(b) < trains.calls(a) ? b : a)); this.keptFor = -1; this.show([[`Wait for the ${t.name}, ${inTime(trains.calls(t))}`, () => this.bring(t)]]); } else this.show(this.sea.offers(w).map(([text, go]) => [text, () => { go(); this.o.moved(); }]));
    } else { const t = this.train(), here = trains.here(t); if (this.wish && here) this.down(); else if (this.wish) this.show([[`${place} in ${inTime(trains.calls(t))}. Skip ahead`, () => this.bring(t)]]); else if (here) this.show([[`Get down at ${place}`, () => this.down()]]); else this.show([]); }
  }
  // let the time pass until this train is just coming in
  bring(t) { this.o.jump(); this.o.trains.arrive(this.o.trains.list.indexOf(t), STATION - 9); }
  show(list) { this.list = list; const text = list.map((l) => l[0]).join('|'); if (text === this.said) return; this.said = text; $('act').replaceChildren(...list.map(([t]) => Object.assign(document.createElement('button'), { className: 'panel', textContent: t }))); [...$('act').children].forEach((b, k) => { b.dataset.k = k; }); $('act').hidden = !text; }
  keyed() { let x = 0, y = 0; for (const k of this.held) { x += KEYS[k][0]; y += KEYS[k][1]; } return [x, y].map((v) => v * (this.quick ? 1 : 0.74)); }
  keys() { addEventListener('keydown', (e) => { this.quick = e.shiftKey; if (!KEYS[e.code] || !(this.moving || this.o.rider.indoors) || this.o.away() || /INPUT/.test(e.target.tagName)) return; e.preventDefault(); this.held.add(e.code); }); addEventListener('keyup', (e) => { this.quick = e.shiftKey; this.held.delete(e.code); }); addEventListener('blur', () => { this.held.clear(); this.stick = [0, 0]; }); }
  thumb(el) { const knob = el.firstElementChild; let id = null; const move = (e) => { const r = el.getBoundingClientRect(), R = r.width / 2, x = (e.clientX - r.left - R) / (R * 0.8), y = (e.clientY - r.top - R) / (R * 0.8), l = Math.max(1, Math.hypot(x, y)); this.stick = [x / l, -y / l]; knob.style.transform = `translate(${(x / l) * R * 0.55}px, ${(y / l) * R * 0.55}px)`; };
    el.onpointerdown = (e) => { id = e.pointerId; el.setPointerCapture(id); move(e); }; el.onpointermove = (e) => e.pointerId === id && move(e); el.onpointerup = el.onpointercancel = (e) => { if (e.pointerId !== id) return; id = null; this.stick = [0, 0]; knob.style.transform = ''; }; }
}
