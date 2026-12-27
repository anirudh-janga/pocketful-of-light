import { el, esc } from './ui.js';
import { carDef, carSprite } from '../art/trainart.js';
import { CARGO } from '../fun/cargo.js';

// A picture of a whole train, drawn from the sprites heading east.
function portrait(t, scale = 3) {
  const total = t.length + 8, c = document.createElement('canvas');
  c.width = total * scale;
  c.height = 30 * scale;
  c.className = 'train-preview';
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.scale(scale, scale);
  g.fillStyle = '#7f7c88'; g.fillRect(0, 21, total, 6);
  g.fillStyle = '#6e4128'; for (let x = 1; x < total; x += 4) g.fillRect(x, 21, 2, 6);
  g.fillStyle = '#3e3c47'; g.fillRect(0, 21, total, 1); g.fillRect(0, 26, total, 1);
  for (const car of t.cars) {
    const d = carDef(car.type), s = carSprite(car.type, car.paint, 0, d.cargo ? (t.load ? CARGO[t.load].vis : 'empty') : '');
    g.drawImage(s.canvas, Math.round(total - 4 - car.at - d.L / 2 - s.ox), Math.round(24 - s.oy));
  }
  return c;
}

const buttons = (...list) => {
  const row = el('div', 'row');
  for (const [label, fn, on] of list) { const b = el('button', 'pbtn' + (on ? ' on' : ''), label); b.onclick = fn; row.append(b); }
  return row;
};

// Tap a train: what it is, where it's going, and a seat aboard.
export function trainCard(game, t) {
  const root = el('div', 'card'), what = game.trains.describe(t);
  root.append(el('h2', '', esc(t.name)));
  const pv = el('div', 'preview-wrap');
  pv.append(portrait(t));
  root.append(pv);
  const next = t.stops[t.next]?.st;
  const facts = [
    what[0].toUpperCase() + what.slice(1),
    t.line.name,
    t.state === 'dwell' ? `Standing at ${t.last.name}` : next ? `Next stop ${next.name}` : '',
    t.seats ? `${t.pax} passengers aboard` : t.load ? `Carrying ${CARGO[t.load].name.toLowerCase()}` : '',
  ];
  for (const f of facts) if (f) root.append(el('p', '', esc(f)));
  root.append(buttons(
    ['Ride along', () => { game.ui.showPanel(null); game.ride(t, true); }, true],
    ['Photograph', () => { game.ui.showPanel(null); game.ride(t); game.camera.toggle(true); }],
    ['Close', () => game.ui.showPanel(null)],
  ));
  return root;
}

// Tap a station: who it serves and which train comes next.
export function stationCard(game, s) {
  const root = el('div', 'card'), town = game.world.towns[s.townId];
  root.append(el('h2', '', esc(s.name)));
  root.append(el('p', '', town ? `Serves ${esc(town.name)}, a ${town.kind} of ${town.pop.toLocaleString()}` : `Freight trains load ${CARGO[s.industry.type].name.toLowerCase()} here`));
  if (town) root.append(el('p', '', `${s.waiting} people waiting`));
  const due = game.trains.list.filter((t) => t.stops[t.next]?.st === s)
    .map((t) => [t, t.state === 'dwell' ? 0 : (t.stops[t.next].at - t.pos + t.line.length) % t.line.length]).sort((a, b) => a[1] - b[1])[0];
  if (due) root.append(el('p', '', `${due[1] ? 'Next train' : 'At the platform'}: ${esc(due[0].name)}, ${esc(game.trains.describe(due[0]))}`));
  root.append(buttons(...(due ? [['Ride that train', () => { game.ui.showPanel(null); game.ride(due[0], true); }, true]] : []), ['Close', () => game.ui.showPanel(null)]));
  return root;
}
