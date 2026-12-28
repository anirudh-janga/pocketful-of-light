import type { PerspectiveCamera } from 'three';
import type { View } from '../draw/view.ts';
// Takes the picture: the same view as on the screen, drawn again far sharper. It is painted
// in four overlapping parts, so that a tablet has the memory for it.
const LONG = 2560;
const EDGE = 72;

export async function takePhoto(view: View, cam: PerspectiveCamera, settled: () => Promise<void>): Promise<HTMLCanvasElement> {
  const a = cam.aspect;
  const W = Math.round((a >= 1 ? LONG : LONG * a) / 2) * 2;
  const H = Math.round((a >= 1 ? LONG / a : LONG) / 2) * 2;
  const own = cam.clone(); // you may look away while it is being made
  own.layers.mask = cam.layers.mask;
  const { mirror, painter, renderer } = view;
  // shapes fine enough for a picture this large
  view.prepare(own, 0, H);
  await settled();
  const kept = [mirror.high, painter.shade] as const;
  [mirror.high, painter.shade] = [1024, true];
  view.prepare(own, 10, H); // time for the last details to have grown
  const [w, h] = [W / 2 + EDGE * 2, H / 2 + EDGE * 2];
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W, H];
  const g = canvas.getContext('2d')!;
  const dots = new Uint8Array(w * h * 4);
  const part = new ImageData(w, h);
  for (const j of [0, 1]) {
    for (const i of [0, 1]) {
      const [x, y] = [(i * W) / 2 - EDGE, (j * H) / 2 - EDGE];
      own.setViewOffset(W, H, x, y, w, h);
      own.updateProjectionMatrix();
      painter.render(view.scene, own, { w, h, lamp: view.sky.now.lamp, whole: H / h, screen: false });
      renderer.readRenderTargetPixels(painter.out(), 0, 0, w, h, dots);
      for (let r = 0; r < h; r++) part.data.set(dots.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4);
      g.putImageData(part, x, y, EDGE, EDGE, W / 2, H / 2);
    }
  }
  [mirror.high, painter.shade] = kept;
  return canvas;
}

export const toFile = (c: HTMLCanvasElement, quality = 0.93): Promise<Blob> =>
  new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('The picture could not be saved.'))), 'image/jpeg', quality));

export function smaller(c: HTMLCanvasElement, long = 640): HTMLCanvasElement {
  const by = long / Math.max(c.width, c.height);
  const s = document.createElement('canvas');
  [s.width, s.height] = [Math.round(c.width * by), Math.round(c.height * by)];
  const g = s.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(c, 0, 0, s.width, s.height);
  return s;
}
