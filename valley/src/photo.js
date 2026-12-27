import * as THREE from 'three';
// Takes the picture: the same view as the frame on screen, drawn again far
// sharper. It is painted in four overlapping parts so tablets have the memory.
export const FRAMES = [{ id: 'full', name: 'Full', a: 0 }, { id: 'classic', name: 'Classic', a: 1.5 }, { id: 'square', name: 'Square', a: 1 }, { id: 'tall', name: 'Tall', a: 0.8 }, { id: 'wide', name: 'Wide', a: 2.2 }];
export const LONG = 2560, EDGE = 72;
// a camera that sees exactly what is inside the frame
export function framed(cam, a) { const c = new THREE.PerspectiveCamera(cam.fov, a || cam.aspect, cam.near, cam.far); if (a > cam.aspect) c.fov = (Math.atan((Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) / a) * 360) / Math.PI; c.position.copy(cam.position); c.quaternion.copy(cam.quaternion); c.updateProjectionMatrix(); c.updateMatrixWorld(); return c; }
export function expose(cam, world, painter, renderer, opts) {
  const a = cam.aspect, W = a >= 1 ? LONG : Math.round((LONG * a) / 2) * 2, H = a >= 1 ? Math.round(LONG / a / 2) * 2 : LONG, tw = W / 2 + EDGE * 2, th = H / 2 + EDGE * 2, can = document.createElement('canvas'); can.width = W; can.height = H; const g = can.getContext('2d'), buf = new Uint8Array(tw * th * 4), img = new ImageData(tw, th), M = world.mirror, H0 = M.H, lazy = world.lazy;
  M.H = 1024; world.lazy = 1; painter.plain = false; world.view(cam, opts.focusAt);
  for (const j of [0, 1]) for (const i of [0, 1]) { const x = (i * W) / 2 - EDGE, y = (j * H) / 2 - EDGE; cam.setViewOffset(W, H, x, y, tw, th); cam.updateProjectionMatrix(); painter.render(world.scene, cam, 'film', { ...opts, w: tw, h: th, whole: H / th, screen: false }); renderer.readRenderTargetPixels(painter.last, 0, 0, tw, th, buf); for (let r = 0; r < th; r++) img.data.set(buf.subarray((th - 1 - r) * tw * 4, (th - r) * tw * 4), r * tw * 4); g.putImageData(img, x, y, EDGE, EDGE, W / 2, H / 2); }
  cam.clearViewOffset(); M.H = H0; world.lazy = lazy; return can;
}
export const toBlob = (c, q = 0.93) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('The picture could not be saved.'))), 'image/jpeg', q));
export function small(c, long = 640) { const k = long / Math.max(c.width, c.height), s = document.createElement('canvas'); s.width = Math.round(c.width * k); s.height = Math.round(c.height * k); const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height); return s; }
