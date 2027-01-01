import { moved, nearer, turned } from './look.ts';
import type { Eye } from './look.ts';
// What fingers, a mouse and the arrow keys do: one finger turns, two come closer and move, a tap leans in.
interface Held { get(): Eye; set(e: Eye): void; tap(x: number, y: number): void }
const TURN = .008, STEP = .12;

export function handle(view: HTMLCanvasElement, held: Held): void {
  const fingers = new Map<number, [number, number]>();
  let began: [number, number, number] | null = null;
  const middle = (): [number, number, number] => {
    const all = [...fingers.values()], x = all.reduce((n, p) => n + p[0], 0) / all.length, y = all.reduce((n, p) => n + p[1], 0) / all.length;
    return [x, y, all.length > 1 ? Math.hypot(all[0][0] - all[1][0], all[0][1] - all[1][1]) : 0];
  };
  view.addEventListener('pointerdown', (e) => {
    view.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, [e.offsetX, e.offsetY]);
    began = fingers.size === 1 ? [e.offsetX, e.offsetY, e.timeStamp] : null;
  });
  view.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return;
    if (began && Math.hypot(e.offsetX - began[0], e.offsetY - began[1]) < 7) return; // a finger is never quite still
    const [x0, y0, apart0] = middle();
    fingers.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (began) { began = null; return; }
    const [x, y, apart] = middle(), [dx, dy] = [x - x0, y - y0], h = view.clientHeight;
    if (fingers.size > 1) held.set(nearer(moved(held.get(), -dx / h, dy / h), apart ? apart0 / apart : 1));
    else if (e.shiftKey || e.buttons === 2) held.set(moved(held.get(), -dx / h, dy / h));
    else held.set(turned(held.get(), dx * TURN, -dy * TURN));
  });
  const up = (e: PointerEvent): void => {
    if (began && e.type === 'pointerup' && e.timeStamp - began[2] < 500) {
      held.tap(began[0] / view.clientWidth * 2 - 1, 1 - began[1] / view.clientHeight * 2);
    }
    began = null;
    fingers.delete(e.pointerId);
  };
  view.addEventListener('pointerup', up);
  view.addEventListener('pointercancel', up);
  view.addEventListener('contextmenu', (e) => e.preventDefault());
  view.addEventListener('wheel', (e) => { e.preventDefault(); held.set(nearer(held.get(), Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0016)))); }, { passive: false });
  const KEYS: Record<string, [number, number]> = { ArrowLeft: [STEP, 0], ArrowRight: [-STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };
  view.addEventListener('keydown', (e) => {
    const k = KEYS[e.key];
    if (!k) return;
    e.preventDefault();
    held.set(turned(held.get(), ...k));
  });
}
