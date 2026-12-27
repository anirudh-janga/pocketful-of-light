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
import { Rider, WAYS } from './camera.js';
const $ = (id) => document.getElementById(id), still = location.hash.includes('still');
const st = { h: 1500, train: 0 };
let world, painter, renderer, cam, rider;
const at = new THREE.Vector3(), way = new THREE.Vector3();
function boot() {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setPixelRatio(1); document.body.prepend(renderer.domElement);
  cam = new THREE.PerspectiveCamera(46, 1.5, 0.12, 1600); world = buildWorld(renderer); rider = new Rider(cam); rider.block = (x, z, y = 0) => village.HOMES.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 0.8 && y < h.y + 3.6); rider.cut = () => blink(); world.trains.skip(9); painter = new Painter(renderer); addEventListener('resize', size); size(); controls(); bar(); world.hour = 7.2; sun(true); $('wait').remove(); document.body.classList.add('ready');
}
function size() { const a = innerWidth / innerHeight, h = Math.round(Math.min(st.h, innerHeight * devicePixelRatio)); renderer.setSize(Math.round(h * a), h, false); cam.aspect = a; }
const ride = () => world.trains.list[st.train];
function look(p, q) { cam.position.copy(p); cam.lookAt(q); cam.fov = rider.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function aim(dt = 0) { rider.update(ride(), dt); }
function paint() { const d = rider.way.dist ? Math.min(30, rider.dist) : 12; world.view(cam, at.copy(cam.position).addScaledVector(cam.getWorldDirection(way), Math.max(10, d))); const { width: w, height: h } = renderer.domElement; painter.render(world.scene, cam, 'film', { w, h, exposure: 0.92, dark: Math.min(1, DAYLIGHT.lamp / 2.2) }); }
function follow(i) { st.train = (i + world.trains.list.length) % world.trains.list.length; rider.go(rider.way.id); bar(); blink(); }
function choose(id) { rider.go(id); bar(); blink(); }
const blink = () => { const c = renderer.domElement; c.classList.remove('cut'); void c.offsetWidth; c.classList.add('cut'); };
function bar() { $('name').textContent = ride().name; $('ways').innerHTML = WAYS.map((w) => `<button data-way="${w.id}" aria-pressed="${w === rider.way}">${w.name}</button>`).join(''); }
const clock = (h) => `${Math.floor(h)}:${String(Math.floor((h % 1) * 6) * 10).padStart(2, '0')}`;
function hourTo(h) { world.hour = h; sun(true); }
let shown = ''; function sun(force) { const t = clock(world.hour); if (t === shown && !force) return; shown = t; $('hour').textContent = t; $('sun').value = world.hour; $('hold').textContent = world.passing ? 'Hold this light' : 'Let time pass'; $('hold').setAttribute('aria-pressed', !world.passing); }
function controls() {
  $('hour').onclick = () => { const o = $('light').hidden; $('light').hidden = !o; $('hour').setAttribute('aria-expanded', o); }; $('sun').oninput = (e) => hourTo(+e.target.value); $('hold').onclick = () => { world.passing = !world.passing; sun(true); }; $('times').onclick = (e) => { const h = e.target.dataset.h; if (h) { hourTo(+h); blink(); } };
  $('prev').onclick = () => follow(st.train - 1); $('next').onclick = () => follow(st.train + 1); $('ways').onclick = (e) => { const w = e.target.dataset.way; if (w) choose(w); };
  const c = renderer.domElement, P = new Map(); let gap = 0;
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
  c.onpointermove = (e) => { const p = P.get(e.pointerId); if (!p) return; if (P.size === 1) rider.drag(e.clientX - p[0], e.clientY - p[1]); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) rider.zoom(gap / g); gap = g; } };
  c.onpointerup = c.onpointercancel = (e) => { P.delete(e.pointerId); gap = 0; }; c.addEventListener('wheel', (e) => { e.preventDefault(); rider.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false }); document.addEventListener('gesturestart', (e) => e.preventDefault());
}
let last = performance.now(), slow = 0;
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(0.05, real); last = now; if (document.hidden) return;
  // keep it smooth: a slightly smaller canvas, then less grass, if the device falls behind
  slow = real > 0.045 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 25 && (world.meadow.density > 0.4 || st.h > 760)) { if (st.h <= 1100 && world.meadow.density > 0.4) { world.meadow.thin(world.meadow.density * 0.7); world.lazy = 2; world.mirror.H = 384; } else st.h = Math.round(st.h * 0.85); slow = 0; size(); }
  world.update(dt); sun(); aim(dt); paint();
}
setTimeout(() => { try { boot(); if (!still) requestAnimationFrame(frame); globalThis.lab = { haunts, KIND, light, land, boats, tea, village, blooms, woods, track, st, world, rider, follow, choose, paint, aim, look, cam, renderer, painter, WAYS }; } catch (e) { console.error(e); ($('wait') || document.body).textContent = 'This device could not open the valley: ' + e.message; } }, 30);
