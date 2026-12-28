import type { Stage } from './stage.ts';
// Drag to turn; right button, Shift or two fingers to move; wheel or pinch to come closer.
export function handle(canvas: HTMLCanvasElement, stage: Stage): void {
  const held = new Map<number, readonly [number, number]>();
  let spread = 0;
  const middle = (): readonly [number, number] => {
    const p = [...held.values()];
    return [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
  };
  const apart = (): number => {
    const [a, b] = [...held.values()];
    return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
  };
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    held.set(e.pointerId, [e.clientX, e.clientY]);
    spread = apart();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!held.has(e.pointerId)) return;
    const [x0, y0] = middle();
    held.set(e.pointerId, [e.clientX, e.clientY]);
    const [x1, y1] = middle();
    if (held.size > 1 || e.shiftKey || e.buttons & 6) stage.pan(x1 - x0, y1 - y0);
    else stage.orbit(x1 - x0, y1 - y0);
    const wide = apart();
    if (spread && wide) stage.zoom(spread / wide);
    spread = wide;
  });
  for (const end of ['pointerup', 'pointercancel'] as const) {
    canvas.addEventListener(end, (e) => {
      held.delete(e.pointerId);
      spread = apart();
    });
  }
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    stage.zoom(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0012)));
  }, { passive: false });
}
