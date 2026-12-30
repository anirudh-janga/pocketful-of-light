import { NONE, push, RIM } from '../src/player/stick.ts';
import { between, must } from './say.ts';
// The sticks for fingers: still in the middle, gentle near it, full at the rim, and even all round.
must('a thumb that rests does nothing', push(4, -4) === NONE);
between('half way out is well under half as hard', push(RIM / 2, 0).x, 0.1, 0.4);
between('the rim is as hard as it goes', push(0, -RIM).y, -1.0001, -0.9999);
must('past the rim is no harder, but it hurries', push(RIM * 1.6, 0).x <= 1.0001 && push(RIM * 1.6, 0).far && !push(RIM * 1.2, 0).far);
let last = 0;
for (let d = 0; d <= RIM; d++) {
  const { x, y } = push(d * Math.SQRT1_2, d * Math.SQRT1_2);
  const hard = Math.hypot(x, y);
  must(`the stick has no jump at ${d} dots`, hard >= last && hard - last < 0.05 && Math.abs(x - y) < 1e-9, `${last} ${hard}`);
  last = hard;
}
