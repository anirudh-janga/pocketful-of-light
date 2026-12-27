import * as THREE from 'three';
import { Painter } from './paint.js';
import { buildWorld } from './world.js';
import * as land from './land.js';
import * as blooms from './flowers.js';
import * as village from './village.js';
import * as tea from './tea.js';
import * as boats from './boats.js';
import * as haunts from './haunts.js';
import { KIND } from './fauna.js';
import * as woods from './woods.js';
import * as track from './track.js';
import { DAYLIGHT } from './sky.js';
import { light } from './light.js';
import { FRAMES, framed, expose, toBlob, small } from './photo.js';
import { sees, describe, where } from './seeing.js';
import { Journal, MOMENTS, LETTERS, PAGES, ask } from './journal.js';
import { IslandMap } from './map.js';
import { Sound, BEDS, CALLS } from './sound.js';
import { PLACES9 } from './places.js';
import { Album, store } from './album.js';
import { Rider, WAYS, BOATWAYS } from './camera.js';
import { Feet } from './feet.js';
import * as walk from './walk.js';
import { ROOM_NAMES } from './inside.js';
import { isle, HERE } from './isles/here.js';
import { ticket, depart, arrived } from './travel.js';
const $ = (id) => document.getElementById(id), still = location.hash.includes('still');
const st = { h: 1200, top: 1500, quick: 0, train: 0, soft: 0, frame: 'full', held: false, away: false };
let feet, island, sound, album, journal, world, painter, renderer, cam, rider;
const at = new THREE.Vector3(), way = new THREE.Vector3();
function boot() {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setPixelRatio(1); document.body.prepend(renderer.domElement);
  cam = new THREE.PerspectiveCamera(46, 1.5, 0.12, 1600); world = buildWorld(renderer); rider = new Rider(cam); rider.block = (x, z, y = 0) => village.HOMES.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 0.8 && y < h.y + 3.6); rider.leafy = (x, z) => woods.all.some((t) => Math.hypot(t.x - x, t.z - z) < t.r * 0.8 + 0.3); rider.cut = () => blink(); feet = new Feet({ rider, world, moved: () => { dials(); bar(); blink(); }, trains: world.trains, place: PLACE.name, riding: () => st.train, away: () => st.away || st.intro, jump: blink, down: () => { rider.go('walk'); dials(); bar(); blink(); }, board: (i) => { st.train = i; rider.go('inside'); dials(); bar(); blink(); } }); world.trains.skip(9); painter = new Painter(renderer); addEventListener('resize', size); size(); controls(); bar(); world.hour = 6.5; sun(true); sound = new Sound(); hush(); island = new IslandMap(world, { still, now: () => st.train, follow, away: (on) => { st.away = on; if (!on) sun(true); }, travel }); { let q = null; try { q = JSON.parse(localStorage.getItem(QUALITY)); } catch { /* first visit */ } if (!still && q?.h > 300) { st.h = st.top = q.h; if (q.d < 1) { world.meadow.thin(Math.max(0.35, q.d)); world.lazy = 2; world.mirror.H = 384; } size(); } } renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); say('The valley had to stop for breath. Tap here to open it again.'); clearTimeout(gone); $('shot').onclick = () => location.reload(); }); album = new Album((o) => { st.away = o; }); album.start(); journal = new Journal((o) => { st.away = o; }); dials(); $('wait').remove(); if (still) begin(); else if (ticket) arrive(); else { st.intro = true; world.passing = false; $('title').hidden = false; $('begin').focus({ preventScroll: true }); }
}
function size() { const a = innerWidth / innerHeight, h = Math.round(Math.min(st.h, innerHeight * devicePixelRatio)); renderer.setSize(Math.round(h * a), h, false); cam.aspect = a; if (album) mask(); }
// the opening view drifts over the lake at sunrise until you are ready
function begin() { st.intro = false; $('title').hidden = true; world.passing = true; world.hour = 7.2; sun(true); document.body.classList.add('ready'); if (!still) { sound.start(); blink(); setTimeout(() => { if (!album.list.length) say('Drag to look around, pinch to come closer, and press the red button to take a picture.'); }, 900); } }
// stepping off at another place: the same train, coming out of the tunnel there
function arrive() { st.train = ticket.train; world.hour = ticket.hour; world.trains.arrive(st.train, (track.MOUTHS[1] / land.RAILS.length) * track.LOOP - 7); if (ticket.way === 'walk') { feet.down(); } else rider.go(ticket.way); world.passing = ticket.passing; bar(); sun(true); document.body.classList.add('ready'); sound.start(); hush(); aim(0); paint(); say(PLACE.name + '. ' + PLACE.about + '.'); requestAnimationFrame(() => requestAnimationFrame(arrived)); }
function travel(id) { if (st.leaving) return; st.leaving = true; const t = ride(); world.trains.arrive(st.train, ((track.MOUTHS[0] + track.MOUTHS[1]) / 2 / land.RAILS.length) * track.LOOP); const way = rider.way.id; rider.go('side'); aim(0); paint(); depart({ at: id, name: PLACES9.find((p) => p.id === id).name, picture: renderer.domElement.toDataURL('image/jpeg', 0.8), train: st.train, way, hour: world.hour, passing: world.passing }); void t; }
const PLACE = PLACES9.find((p) => p.id === HERE);
const hush = () => { $('sound').textContent = sound.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', sound.on); };
const from = new THREE.Vector3(), to = new THREE.Vector3(); function drift() { const a = Math.sin(world.t * 0.045); from.set(-20 + a * 9, 4.2, 52.5); to.set(8 + a * 3, 8.5, -30); rider.fov = 46; look(from, to); cam.fov = cam.aspect < 1 ? 62 : 46; cam.updateProjectionMatrix(); }
// remembers how much this device can draw, so the next visit starts smooth
const QUALITY = 'valley-quality', keep = () => { try { localStorage.setItem(QUALITY, JSON.stringify({ h: st.h, d: world.meadow.density })); } catch { /* measured again next time */ } };
const ride = () => world.trains.list[st.train];
function look(p, q) { cam.position.copy(p); cam.lookAt(q); cam.fov = rider.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function aim(dt = 0) { if (st.intro) return drift(); rider.update(ride(), dt, world.scene, world.t); painter.small = rider.indoors; }
function paint() { const d = rider.way.dist ? Math.min(30, rider.dist) : 12; world.view(cam, at.copy(cam.position).addScaledVector(cam.getWorldDirection(way), Math.max(10, d))); const { width: w, height: h } = renderer.domElement; painter.plain = st.top < 1050; painter.render(world.scene, cam, 'film', { w, h, ...finish() }); }
const finish = () => ({ exposure: 0.92 - 0.15 * Math.max(0, 1 - DAYLIGHT.lamp / 0.6), day: Math.max(0, 1 - DAYLIGHT.lamp / 0.9), dark: Math.min(1, DAYLIGHT.lamp / 2.2), soft: st.soft * 0.02, focus: st.soft ? subject() : 10, focusAt: at });
// focus on whatever matters most near the middle of the frame
const pt = new THREE.Vector3(); function subject() { let best = 0, d = 30; const look = (p, up, w) => { pt.copy(p); pt.y += up; const D = pt.distanceTo(cam.position); pt.project(cam); if (pt.z > 1 || Math.abs(pt.x) > 0.8 || Math.abs(pt.y) > 0.8) return; const s = (w / (2 + D)) * (1.1 - Math.hypot(pt.x, pt.y)); if (s > best) { best = s; d = D; } }; for (const t of world.trains.list) for (const c of t.cars) if (c.group.visible) look(c.group.position, 0.7, 1.6); for (const a of world.fauna.list) if (a.o.visible && a.kind !== 'firefly' && a.kind !== 'butterfly') look(a.o.position, 0.2, 0.9); return d; }
let busy = false; async function snap() {
  if (busy || st.intro) return; busy = true; try {
    const frame = FRAMES.find((f) => f.id === st.frame), c = framed(cam, frame.a), seen = sees(c, world), told = describe(seen, c, world.hour); at.copy(cam.position).addScaledVector(cam.getWorldDirection(way), 12); if (rider.indoors) { const id = 'room-' + ride().id; seen.unshift({ type: 'room', id, name: ROOM_NAMES[id], n: 1, size: 1 }); if (rider.room.dark > 0.5) Object.assign(told, { title: ROOM_NAMES[id], place: 'The tunnel', with: [] }); else told.with.unshift(ROOM_NAMES[id]); }
    const can = expose(c, world, painter, renderer, finish()), thumb = await toBlob(small(can), 0.85), blob = await toBlob(can), p = { id: Date.now(), ...told, hour: world.hour, seen: seen.map(({ type, id, n, size, air }) => ({ type, id, n, size, ...(air && { air }) })), w: can.width, h: can.height, blob, thumb };
    flash(); const kept = await album.add(p); shown2(p, kept, journal.add(p, small(can, 200).toDataURL('image/jpeg', 0.72))); return p;
  } catch (e) { console.error(e); say('That picture did not work. Try once more.'); } finally { busy = false; }
}
const flash = () => { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); };
let gone = 0; function say(text) { $('shot').hidden = false; $('shotImg').hidden = true; $('shotText').textContent = text; clearTimeout(gone); gone = setTimeout(() => ($('shot').hidden = true), 3200 + text.length * 45); }
const names = (l) => (l.length > 3 ? `${l.slice(0, 2).join(', ')} and ${l.length - 2} more` : l.join(', ').replace(/, ([^,]*)$/, ' and $1'));
function shown2(p, kept, news) { const more = news.thanks ? `${news.thanks.from}: “${news.thanks.thanks}”` : news.moments.length ? `A special moment: ${names(news.moments)}.` : news.found.length ? `New in your journal: ${names(news.found)}.` : ''; say(kept ? `${p.title}. ${where(p)}. ${more}` : 'There was no room to keep this picture. Save it from the album before you leave.'); const i = $('shotImg'); URL.revokeObjectURL(i.src); i.src = URL.createObjectURL(p.thumb); i.hidden = false; $('shot').onclick = () => { $('shot').hidden = true; album.open(p); }; }
// the lines of the frame, over the view
function mask() { const f = FRAMES.find((q) => q.id === st.frame), m = $('frame'), A = innerWidth / innerHeight, w = f.a > A ? innerWidth : innerHeight * f.a; m.hidden = !f.a; m.style.width = w + 'px'; m.style.height = (f.a > A ? innerWidth / f.a : innerHeight) + 'px'; }
const DIALS = { zoom: ['lens', 1], height: ['rise', 0], tilt: ['lean', 0] };
function dials() { for (const [id, [k]] of Object.entries(DIALS)) $(id).value = k === 'lens' ? Math.log2(rider.lens) : rider[k]; $('soft').value = st.soft; $('still').setAttribute('aria-pressed', st.held); $('still').textContent = st.held ? 'Let it move' : 'Hold the moment'; $('frames').innerHTML = FRAMES.map((f) => `<button data-f="${f.id}" aria-pressed="${f.id === st.frame}">${f.name}</button>`).join(''); mask(); }
function camera(on) { document.body.classList.toggle('shooting', on); $('tools').hidden = !on; $('cameraBtn').setAttribute('aria-expanded', on); if (!on) st.held = false; dials(); }
function follow(i) { feet.forget(); if (feet.walking || rider.way.id.startsWith('boat')) rider.go('side'); st.train = (i + world.trains.list.length) % world.trains.list.length; rider.go(rider.way.id); dials(); bar(); blink(); }
function choose(id) { if (id === 'walk') { if (feet.sea.aboard) { if (feet.sea.land()) bar(); } else if (!feet.walking) feet.ask(); return; } if (!feet.sea.aboard || !BOATWAYS.some((w) => w.id === id)) feet.forget(); rider.go(id); dials(); bar(); blink(); }
const blink = () => { const c = renderer.domElement; c.classList.remove('cut'); void c.offsetWidth; c.classList.add('cut'); };
function bar() { document.body.classList.toggle('walking', feet.walking); document.body.classList.toggle('moving', feet.moving); $('name').textContent = ride().name; document.body.classList.toggle('afloat', feet.sea.aboard); $('ways').innerHTML = (feet.sea.aboard ? [...BOATWAYS, { id: 'side', name: 'Trains' }] : WAYS).map((w) => `<button data-way="${w.id}" aria-pressed="${w === rider.way}">${w.name}</button>`).join(''); }
const clock = (h) => `${Math.floor(h)}:${String(Math.floor((h % 1) * 6) * 10).padStart(2, '0')}`;
function hourTo(h) { world.hour = h; sun(true); }
let shown = ''; function sun(force) { const t = clock(world.hour); if (t === shown && !force) return; shown = t; $('hour').textContent = t; $('sun').value = world.hour; $('hold').textContent = world.passing ? 'Hold this light' : 'Let time pass'; $('hold').setAttribute('aria-pressed', !world.passing); }
function controls() {
  $('begin').onclick = begin; $('sound').onclick = () => { sound.toggle(); hush(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) sound.c?.suspend?.(); else sound.wake(); }); addEventListener('pointerdown', () => sound.c && sound.c.state !== 'running' && !document.hidden && sound.wake()); $('shutter').onclick = snap; $('cameraBtn').onclick = () => camera($('tools').hidden); $('done').onclick = () => camera(false); $('still').onclick = () => { st.held = !st.held; dials(); }; $('frames').onclick = (e) => { const f = e.target.dataset.f; if (f) { st.frame = f; dials(); } }; $('zoom').oninput = (e) => (rider.lens = 2 ** +e.target.value); $('height').oninput = (e) => (rider.rise = +e.target.value); $('tilt').oninput = (e) => (rider.lean = +e.target.value); $('soft').oninput = (e) => (st.soft = +e.target.value); $('level').onclick = () => { rider.lens = 1; rider.rise = rider.lean = st.soft = 0; dials(); }; addEventListener('keydown', (e) => { if (e.key === ' ' && !st.away && !/BUTTON|INPUT|A/.test(e.target.tagName)) { e.preventDefault(); snap(); } });
  $('hour').onclick = () => { const o = $('light').hidden; $('light').hidden = !o; $('hour').setAttribute('aria-expanded', o); }; $('sun').oninput = (e) => hourTo(+e.target.value); $('hold').onclick = () => { world.passing = !world.passing; sun(true); }; $('times').onclick = (e) => { const h = e.target.dataset.h; if (h) { hourTo(+h); blink(); } };
  $('prev').onclick = () => follow(st.train - 1); $('next').onclick = () => follow(st.train + 1); $('ways').onclick = (e) => { const w = e.target.dataset.way; if (w) choose(w); };
  const c = renderer.domElement, P = new Map(); let gap = 0;
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
  c.onpointermove = (e) => { const p = P.get(e.pointerId); if (!p) return; if (P.size === 1) rider.drag(e.clientX - p[0], e.clientY - p[1]); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) rider.zoom(gap / g); gap = g; } };
  c.onpointerup = c.onpointercancel = (e) => { P.delete(e.pointerId); gap = 0; }; c.addEventListener('wheel', (e) => { e.preventDefault(); rider.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false }); document.addEventListener('gesturestart', (e) => e.preventDefault());
}
let last = performance.now(), slow = 0;
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(0.05, real); last = now; if (document.hidden || st.away || st.leaving || busy) return;
  // keep it smooth: a slightly smaller canvas, then less grass, if the device falls behind
  slow = real > 0.045 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 25 && (world.meadow.density > 0.4 || st.h > 760)) { if (st.h <= 1100 && world.meadow.density > 0.4) { world.meadow.thin(world.meadow.density * 0.7); world.lazy = 2; world.mirror.H = 384; } else st.h = Math.round(st.h * 0.85); slow = 0; st.top = st.h; st.quick = 0; size(); keep(); } else if (real < 0.0185 && st.h < st.top) { if (++st.quick > 150) { st.h = Math.min(st.top, st.h + 150); st.quick = 0; size(); } } else st.quick = 0;
  if (!st.held) world.update(dt); sun(); feet.update(st.held ? 0 : dt); aim(st.held ? 0 : dt); sound.muffle = rider.indoors ? 0.35 + 0.65 * rider.room.dark : 0; sound.update(world, cam, dt); paint();
}
setTimeout(() => { try { boot(); if (!still) requestAnimationFrame(frame); globalThis.lab = { isle, HERE, travel, island, sound, BEDS, CALLS, begin, inside: rider.room, ROOM_NAMES, journal, MOMENTS, LETTERS, PAGES, ask, snap, album, store, sees, framed, describe, camera, dials, haunts, KIND, light, land, boats, tea, village, blooms, woods, track, walk, feet, st, world, rider, follow, choose, paint, aim, look, cam, renderer, painter, WAYS }; } catch (e) { console.error(e); ($('wait') || document.body).textContent = 'This device could not open the valley: ' + e.message; } }, 30);
