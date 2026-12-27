import { el, esc } from '../ui/ui.js';
import { store } from './store.js';
import { stars } from './camera.js';
import { GUIDE, ENTRIES, REWARDS } from './guide.js';

// The album: your photographs, and the field guide of things to find.
export function album(game, tab = 'photos') {
  const root = el('div', 'album');
  const open = (t) => game.ui.showPanel(album(game, t), true);
  const found = ENTRIES.filter((e) => game.guide.best[e.id]).length;
  const tabs = el('div', 'row tabs');
  for (const [id, label] of [['photos', 'Photographs'], ['guide', `Field guide ${found}/${ENTRIES.length}`], ['rewards', 'Renown']]) {
    const b = el('button', 'pbtn small' + (tab === id ? ' on' : ''), label);
    b.onclick = () => open(id);
    tabs.append(b);
  }
  const close = el('button', 'pbtn small', 'Close');
  close.style.marginLeft = 'auto';
  close.onclick = () => game.ui.showPanel(null);
  tabs.append(close);
  root.append(tabs);
  const body = el('div', 'body');
  root.append(body);
  if (tab === 'photos') photos(game, body);
  else if (tab === 'guide') guide(game, body);
  else rewards(game, body);
  return root;
}

async function photos(game, body) {
  let list;
  try { list = await store.all(); } catch { body.append(el('p', '', 'Your photographs couldn’t be opened just now. Close the album and try again.')); return; }
  body.innerHTML = '';
  if (!list.length) { body.append(el('p', 'empty', 'No photographs yet. Tap Ride to find a train, then Camera to take its picture.')); return; }
  const grid = el('div', 'grid');
  for (const p of list) {
    const b = el('button', 'paper');
    const img = el('img'); img.src = p.url; img.alt = p.caption; img.draggable = false;
    b.append(img, el('div', 'cap', `${esc(p.caption)}<br>${stars(p.stars)}`));
    b.onclick = () => one(game, body, p);
    grid.append(b);
  }
  body.append(grid);
}

// One photograph, large.
function one(game, body, p) {
  body.innerHTML = '';
  const pic = el('div', 'paper large');
  const img = el('img'); img.src = p.url; img.alt = p.caption; img.draggable = false;
  pic.append(img, el('div', 'cap', `${esc(p.caption)}<br><small>${esc(p.when)}</small> ${stars(p.stars)}`));
  const row = el('div', 'row end');
  const back = el('button', 'pbtn', 'Back');
  back.onclick = () => photos(game, body);
  const save = el('button', 'pbtn', 'Save image');
  save.onclick = () => download(p);
  let sure = false;
  const bin = el('button', 'pbtn', 'Throw away');
  bin.onclick = async () => {
    if (!sure) { sure = true; bin.textContent = 'Tap again to throw away'; bin.classList.add('danger'); return; }
    await store.drop(p.id);
    photos(game, body);
  };
  row.append(back, save, bin);
  body.append(pic, row);
}

// Save an enlarged copy, so the pixels stay crisp in other apps.
function download(p) {
  const img = new Image();
  img.onload = () => {
    const k = Math.max(2, Math.round(1600 / img.width)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((blob) => {
      const a = document.createElement('a'), url = URL.createObjectURL(blob);
      a.href = url;
      a.download = `${p.caption.replace(/[^\w ]+/g, '')}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    });
  };
  img.src = p.url;
}

function guide(game, body) {
  body.append(el('p', 'muted', 'Photograph each of these with a train in the picture. Your best stars count.'));
  for (const s of GUIDE) {
    body.append(el('h3', '', s.shelf));
    const list = el('div', 'entries');
    for (const e of s.items) {
      const n = game.guide.best[e.id] || 0, rare = s.shelf === 'Rare trains' && !game.trains.list.some((t) => t.special === e.name);
      list.append(el('div', 'entry' + (n ? ' got' : ''), `<span>${rare ? 'Not in service yet' : e.name}${e.hint ? ` <small>(${e.hint})</small>` : ''}</span>${stars(n)}`));
    }
    body.append(list);
  }
}

function rewards(game, body) {
  const now = game.guide.renown;
  body.append(el('h2', '', `Renown ${now}`), el('p', '', 'Every new or better entry in the field guide adds its stars, and so does each assignment. Photographs of three stars or more also bring visitors to the nearest station, and the town around it grows.'));
  const list = el('div', 'entries one');
  for (const r of REWARDS) list.append(el('div', 'entry' + (now >= r.at ? ' got' : ''), `<span>${r.what}</span><b>${now >= r.at ? '✓' : r.at}</b>`));
  body.append(list);
}

// Requests from the newspaper.
export function assignments(game) {
  const root = el('div', 'board');
  root.append(el('h2', '', 'Assignments'), el('p', 'muted', 'The Valley Gazette is looking for:'));
  for (const j of game.guide.jobs) {
    const card = el('div', 'req');
    card.append(el('p', '', game.guide.text(j)), el('p', 'muted', `${j.stars} stars or better · +${j.pay} renown`));
    const row = el('div', 'row');
    const go = el('button', 'pbtn small on', 'Find one');
    go.onclick = () => {
      const t = game.guide.lead(j);
      game.ui.showPanel(null);
      if (t) game.ride(t, true);
    };
    const skip = el('button', 'pbtn small', 'Ask for another');
    skip.onclick = () => { game.guide.jobs = game.guide.jobs.filter((q) => q !== j); game.guide.fill(); game.persist(); game.ui.showPanel(assignments(game)); };
    row.append(go, skip);
    card.append(row);
    root.append(card);
  }
  const f = game.festivals.cur;
  if (f) root.append(el('p', '', `${f.name} is on: ${f.blurb.toLowerCase()}.`));
  const br = el('div', 'row end'), close = el('button', 'pbtn', 'Close');
  close.onclick = () => game.ui.showPanel(null);
  br.append(close);
  root.append(br);
  return root;
}
