import * as THREE from 'three';
import { Painter } from './paint.js';
import { buildWorld } from './world.js';
import * as land from './land.js';
import { clamp } from './util.js';
const { rail, hAt } = land;
const $ = (id) => document.getElementById(id);
const st = { u: 0.05, yaw: 0.9, pitch: 0.16, dist: 9, fov: 46, h: 1500, t: 0, still: location.hash.includes('still') };
let world, painter, renderer, cam;
const at = new THREE.Vector3(), way = new THREE.Vector3(), focus = new THREE.Vector3();
function boot() {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setPixelRatio(1); document.body.prepend(renderer.domElement);
  cam = new THREE.PerspectiveCamera(46, 1.5, 0.12, 1600); world = buildWorld(); painter = new Painter(renderer); addEventListener('resize', size); size(); controls(); $('wait').remove();
}
function size() { const a = innerWidth / innerHeight, h = Math.round(Math.min(st.h, innerHeight * devicePixelRatio)); renderer.setSize(Math.round(h * a), h, false); cam.aspect = a; }
// the camera travels with the line; dragging swings it round
function aim() {
  rail.getPointAt(st.u % 1, focus); focus.y += 0.9; rail.getTangentAt(st.u % 1, way); const y = Math.atan2(way.x, way.z) + Math.PI + st.yaw, c = Math.cos(st.pitch); at.set(focus.x + Math.sin(y) * c * st.dist, focus.y + Math.sin(st.pitch) * st.dist, focus.z + Math.cos(y) * c * st.dist); at.y = Math.max(at.y, hAt(at.x, at.z) + 0.6, 0.5);
  look(at, focus);
}
function look(p, q) { cam.position.copy(p); cam.lookAt(q); cam.fov = st.fov * (cam.aspect < 1 ? 1.25 : 1); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function paint() { world.view(cam, at.copy(cam.position).addScaledVector(cam.getWorldDirection(way), 16)); const { width: w, height: h } = renderer.domElement; painter.render(world.scene, cam, 'film', { w, h, exposure: 0.92 }); }
function controls() {
  const c = renderer.domElement, P = new Map(); let gap = 0;
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
  c.onpointermove = (e) => { const p = P.get(e.pointerId); if (!p) return; if (P.size === 1) { st.yaw -= (e.clientX - p[0]) * 0.005; st.pitch = clamp(st.pitch + (e.clientY - p[1]) * 0.004, -0.1, 1.2); } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; } };
  c.onpointerup = c.onpointercancel = (e) => { P.delete(e.pointerId); gap = 0; }; c.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
}
const zoom = (k) => { st.dist = clamp(st.dist * k, 3, 45); };
let last = performance.now(), slow = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000), real = (now - last) / 1000; last = now; if (document.hidden) return;
  // keep it smooth: a slightly smaller canvas, then less grass, if the device falls behind
  slow = real > 0.045 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 25 && (world.meadow.density > 0.4 || st.h > 760)) { if (st.h <= 1100 && world.meadow.density > 0.4) world.meadow.thin(world.meadow.density * 0.7); else st.h = Math.round(st.h * 0.85); slow = 0; size(); }
  st.t += dt; st.u += dt * 0.0085; world.update(dt, st.t); aim(); paint();
}
setTimeout(() => { try { boot(); if (!st.still) requestAnimationFrame(frame); globalThis.lab = { land, st, world, paint, aim, look, cam, renderer, painter }; } catch (e) { console.error(e); ($('wait') || document.body).textContent = 'This device could not open the valley: ' + e.message; } }, 30);
