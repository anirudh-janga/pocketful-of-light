import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU } from '../lib/numbers.ts';
// Pictures of grass, drawn stroke by stroke when the meadow is first laid.

function paper(w: number, h: number, colour: string): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  const g = c.getContext('2d')!;
  g.fillStyle = colour;
  g.fillRect(0, 0, w, h);
  return g;
}

/** How many tufts lie side by side in the picture of them. */
export const TUFTS = 4;
/** Tufts seen from the side. Red: where a blade is. Green: how light that blade is. */
export function tuftPicture(): THREE.Texture {
  const [W, H, BLADES] = [512, 512, 15];
  const g = paper(W * TUFTS, H, 'rgb(0,128,0)');
  const d = dice(5);
  for (let n = 0; n < TUFTS; n++) {
    for (let i = 0; i < BLADES; i++) {
      const x = W * (0.16 + 0.68 * ((i + d.next()) / BLADES));
      const out = x / W * 2 - 1;
      const up = H * (1 - (0.55 + 0.42 * d.next()) * (1 - 0.25 * Math.abs(out)));
      const w = 14 + 10 * d.next();
      const tip = Math.min(W - 12, Math.max(12, x + out * 84 + (d.next() - 0.5) * 88));
      const [side, half] = [x + (tip - x) * 0.2, H - (H - up) * 0.55];
      g.fillStyle = `rgb(255,${Math.round(85 + 95 * d.next())},0)`;
      g.setTransform(1, 0, 0, 1, n * W, 0);
      g.beginPath();
      g.moveTo(x - w * 0.35, H);
      g.quadraticCurveTo(side - w * 1.3, half, tip, up);
      g.quadraticCurveTo(side + w * 1.3, half, x + w * 0.35, H);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(g.canvas);
  t.anisotropy = 4;
  return t;
}

/** Short grass seen from above, thousands of strokes deep: dark ones first, light ones on top. It repeats. */
export function undergrowthPicture(): THREE.Texture {
  const [N, STROKES, LONGEST] = [1024, 5200, 130];
  const g = paper(N, N, 'rgb(70,70,70)');
  const d = dice(21);
  for (let i = 0; i < STROKES; i++) {
    const [x, y] = [d.next() * N, d.next() * N];
    // neighbours lie much the same way, as grass does
    const turn = (Math.sin((x / N) * TAU * 2) + Math.cos((y / N) * TAU * 2) + (d.next() - 0.5) * 2) * 1.3;
    const [ax, ay] = [Math.cos(turn), Math.sin(turn)];
    const [long, w, bend] = [42 + 62 * d.next(), 4 + 4.5 * d.next(), (d.next() - 0.5) * 34];
    const light = Math.round(72 + 150 * (i / STROKES) * (0.55 + 0.45 * d.next()) + 26 * d.next());
    const shade = g.createLinearGradient(0, 0, long, bend);
    shade.addColorStop(0, `rgb(${Math.round(light * 0.55)},0,0)`);
    shade.addColorStop(1, `rgb(${light},0,0)`);
    g.fillStyle = shade;
    for (const sx of [x - N, x, x + N]) {
      for (const sy of [y - N, y, y + N]) { // what hangs over one side comes in at the other
        if (Math.min(sx, sy) < -LONGEST || Math.max(sx, sy) > N + LONGEST) continue;
        g.setTransform(ax, ay, -ay, ax, sx, sy);
        g.beginPath();
        g.moveTo(0, w * 0.6);
        g.quadraticCurveTo(long / 2, w, long, bend);
        g.quadraticCurveTo(long / 2, -w, 0, -w * 0.6);
        g.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(g.canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
