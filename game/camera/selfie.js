// The camera turned round: you hold it at arm's length, with the place behind you, and a neighbor may lean in.
// Where everybody stands follows from the drawings (head, arm and lower edge, in meters) and from the lens.

export const POSES = [['self1', 'Peace'], ['self3', 'Hello'], ['self2', 'Shy']];
export const MOODS = [['smile', 'Smile'], ['calm', 'Calm'], ['laugh', 'Laugh'], ['surprised', 'Oh!'], ['wink', 'Wink'], ['cheeky', 'Cheeky']];
/** As far as an arm reaches, and where a friend's face is when they lean in behind. */
export const REACH = .72, BEHIND = .92;
/** The lenses an arm is long enough for, in millimeters. */
export const LENSES = [24, 28, 35, 50];

/**
 * What the lens is pointed at, in the drawing's own meters: [across, up].
 * The outstretched arm has to leave the picture on the right, and the lower edge of the drawing must stay below it.
 */
export function aimAt({ arm, head, foot }, half, wide) {
  const across = half * (wide ? 4 / 3 : 3 / 4);
  return [Math.min(arm - .055 - across, across * .28), Math.max(foot + half, head - half * .24)];
}

/** Where a friend's face is, in meters beside and above the middle of the picture, when it is `tall` above their feet: those stay out of it. */
export const friendAt = (half, wide, tall) => { const h = half * BEHIND / REACH; return [h * (wide ? .70 : .46), Math.min(h * .33, tall - .10 - h)]; };

const KEPT = { calm: null, wink: 'smile', cheeky: 'laugh' };       // the neighbors have fewer faces than you
/** The face for now; eyes close for a moment every few seconds, but never while the picture is taken. */
export function faceNow(mood, time, taking, friend) {
  if (!taking && time % 4.1 < .13) return 'blink';
  return friend && mood in KEPT ? KEPT[mood] : mood === 'calm' ? null : mood;
}

/** "Hana and Juna at the square": the title of a selfie. */
export function selfieTitle(names, place) {
  const before = { 'the village': 'in', 'the bakery': 'in', 'the train': 'on', 'the lavender': 'in', 'the lake': 'by', 'the campfire': 'by' }[place] || 'at';
  return `${names.join(' and ')} ${before} ${place}`;
}
