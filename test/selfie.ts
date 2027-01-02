import { aimAt, BEHIND, faceNow, friendAt, LENSES, MOODS, REACH, selfieTitle } from '../game/camera/selfie.js';
import { must } from './say.ts';
// A selfie is framed so that nothing looks cut off: the arm leaves at the edge, and no lower end of a drawing shows.
const me = { arm: .4558, head: .8961, foot: .303 };
for (const wide of [false, true]) {
  for (const mm of LENSES) {
    const half = REACH * (wide ? 12 : 16) / mm, across = half * (wide ? 4 / 3 : 3 / 4), [x, y] = aimAt(me, half, wide), at = `${mm} mm, ${wide ? 'wide' : 'tall'}`;
    must(`${at}: the arm reaches out of the picture`, x + across < me.arm);
    must(`${at}: the lower end of the drawing stays below it`, y - half >= me.foot - 1e-9);
    must(`${at}: the whole face is in the picture`, x - across < -.14 && me.head + .14 < y + half);
    for (const tall of [.78, .96]) {
      const [, up] = friendAt(half, wide, tall), lower = half * BEHIND / REACH;
      must(`${at}: a friend's feet stay out of it`, up - tall <= -lower);
    }
  }
}
must('eyes close now and then', faceNow('smile', .05, false, false) === 'blink');
must('but not while the picture is taken', faceNow('smile', .05, true, false) === 'smile');
must('a neighbor has a face for each of yours', MOODS.every(([m]) => [null, 'smile', 'laugh', 'surprised'].includes(faceNow(m, 1, false, true))));
must('a selfie says who and where', selfieTitle(['Hana', 'Juna'], 'the square') === 'Hana and Juna at the square' && selfieTitle(['Ren'], 'the lake') === 'Ren by the lake');
