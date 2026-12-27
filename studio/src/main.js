import * as THREE from 'three';
import { buildScene, VIEWS, TIMES, land, RAIL, railZ } from './scene.js';
import { Painter } from './paint.js';

const $ = (id) => document.getElementById(id);
const st = { style: 'film', view: 0, time: 'Day', yaw: 0, pitch: 0, fov: 40, h: 1500, frozen: false };
let world, painter, renderer, cam;

function boot() {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.prepend(renderer.domElement);
  cam = new THREE.PerspectiveCamera(40, 1.5, 0.15, 1500); world = buildScene(); painter = new Painter(renderer);
  $('view').innerHTML = VIEWS.map((v, i) => `<option value="${i}">${v.name}</option>`).join(''); $('time').innerHTML = Object.keys(TIMES).map((t) => `<option>${t}</option>`).join('');
  $('view').onchange = (e) => set({ view: +e.target.value }); $('time').onchange = (e) => set({ time: e.target.value }); $('shot').onclick = shoot; $('back').onclick = () => { $('card').className = ''; st.frozen = false; };
  addEventListener('resize', resize); resize(); controls(); set({ view: 0 }); $('wait').remove();
}
function set(o) {
  Object.assign(st, o); if ('view' in o) { const v = VIEWS[st.view]; st.yaw = st.pitch = 0; st.fov = v.fov; world.place(v.train); world.stand(v); }
  world.light(st.time, new THREE.Vector3().fromArray(VIEWS[st.view].at).lerp(new THREE.Vector3(...VIEWS[st.view].look), 0.6).setY(6)); $('view').value = st.view; $('time').value = st.time; aim();
}
function resize() { renderer.setPixelRatio(1); size(); }
function size() { const a = innerWidth / innerHeight, h = Math.round(Math.min(st.h, innerHeight * devicePixelRatio)); renderer.setSize(Math.round(h * a), h, false); cam.aspect = a; cam.updateProjectionMatrix(); }
const eye = new THREE.Vector3(), dir = new THREE.Vector3();
function aim() {
  const v = VIEWS[st.view]; eye.set(v.at[0], Math.max(land(v.at[0], v.at[2]), 0) + v.up, v.at[2]); dir.set(...v.look).sub(eye).normalize(); const yaw = Math.atan2(dir.x, dir.z) + st.yaw, p = Math.max(-1.2, Math.min(1.2, Math.asin(dir.y) + st.pitch));
  cam.position.copy(eye); cam.lookAt(eye.x + Math.sin(yaw) * Math.cos(p), eye.y + Math.sin(p), eye.z + Math.cos(yaw) * Math.cos(p)); cam.fov = st.fov * (cam.aspect < 1 ? 1.25 : 1); cam.updateProjectionMatrix();
}
const paint = (o = {}) => { const { width: w, height: h } = renderer.domElement; painter.render(world.scene, cam, st.style, { w, h, dark: st.time === 'Night' ? 1 : 0, exposure: { Day: 0.92, 'Golden hour': 1.05, Night: 1.25 }[st.time], ...o }); };
function shoot() {
  st.frozen = true; const live = st.h, a = innerWidth / innerHeight, h = Math.round(Math.min(1600, 2400 / a)); renderer.setSize(Math.round(h * a), h, false); paint(); const url = renderer.domElement.toDataURL('image/jpeg', 0.93); st.h = live; size(); $('card').querySelector('img').src = url; $('card').querySelector('figcaption').textContent = `${VIEWS[st.view].name}, ${st.time.toLowerCase()}`; $('card').className = 'on';
}
function controls() {
  const c = renderer.domElement, P = new Map(); let gap = 0;
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
  c.onpointermove = (e) => { const p = P.get(e.pointerId); if (!p) return; const k = (st.fov / innerHeight) * 0.0175; if (P.size === 1) { st.yaw += (e.clientX - p[0]) * k; st.pitch += (e.clientY - p[1]) * k; } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; } };
  c.onpointerup = c.onpointercancel = (e) => { P.delete(e.pointerId); gap = 0; }; c.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
}
const zoom = (k) => { st.fov = Math.max(12, Math.min(65, st.fov * k)); };

let last = performance.now(), slow = 0, T = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = (now - last) / 1000; last = now; if (st.frozen || document.hidden) return;
  // keep it smooth: a slightly smaller canvas, then less grass, if the device falls behind
  slow = dt > 0.045 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 25 && (world.density > 0.5 || st.h > 760)) { if (st.h <= 1100 && world.density > 0.5) world.thin(world.density * 0.7); else st.h = Math.round(st.h * 0.85); slow = 0; size(); }
  T += Math.min(dt, 0.05); world.update(Math.min(dt, 0.05), T); aim(); paint();
}
setTimeout(() => { try { boot(); if (!location.hash.includes('still')) requestAnimationFrame(frame); globalThis.lab = { st, set, world, paint, aim, cam, painter, renderer, size, resize }; } catch (e) { console.error(e); ($('wait') || document.body).textContent = 'This device could not start the 3D painter: ' + e.message; } }, 30);
