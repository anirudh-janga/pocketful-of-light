// The doors that somebody uses: where each stands, who makes it open, and how far it has swung.
// Both views read the same doors, so they show the same door at the same angle at the same moment.

/**
 * The houses come as they stand in the village: x, y, r (turned) and s (size).
 * In a door's own measure x runs across it from its middle, and y goes into the house from its face.
 */
export function makeDoors({ bake, mill, cottage, station, own }) {
  // c: the middle on its wall. w: how wide. f: how far the face lies before the middle of the house. z0, z1: its feet and its top
  const DOORS = [
    { h: bake, c: bake.door, w: .76, f: -2.24, z0: .09, z1: 1.47 },
    { h: mill, c: 0, w: .60, f: -1.3, z0: .02, z1: 1.22 },
    { h: station, c: 0, w: .72, f: -1.0, z0: .475, z1: 1.825 },
    { h: cottage, c: 0, w: .5, f: -1.1, z0: .325, z1: 1.275 },
    { h: own, c: 0, w: .5, f: -1.1, z0: .325, z1: 1.275 }, // the traveler's own
  ].map((d) => ({ ...d, s: d.h.s, open: 0, a: 0, v: 0, hold: 0 }));
  const shop = DOORS[0], front = DOORS[4];

  /** A place at a door, in the village. */
  const atDoor = (d, x, y) => {
    const c = Math.cos(d.h.r), s = Math.sin(d.h.r), p = (d.c + x) * d.s, q = (d.f + y) * d.s;
    return { x: d.h.x + p * c - q * s, y: d.h.y + p * s + q * c };
  };
  /** A place in the village, as the door sees it. */
  const ofDoor = (d, x, y) => {
    const a = x - d.h.x, b = y - d.h.y, c = Math.cos(d.h.r), s = Math.sin(d.h.r);
    return [(a * c + b * s) / d.s - d.c, (-a * s + b * c) / d.s - d.f];
  };
  /** Someone's bed lies behind a door: they walk up to it, it opens, and they go in. */
  const home = (d) => {
    const a = atDoor(d, 0, .5), b = atDoor(d, 0, -.62);
    return { x: a.x, y: a.y, a: d.h.r + Math.PI / 2, act: 'in', step: [b.x, b.y] };
  };

  /** The same way, but whoever goes in or out of the bakery takes the middle of its doorway. */
  function through(way, x, y) {
    const inside = (p) => p[1] >= -.1, close = (p) => Math.abs(p[1] + .04) < .5;
    const P = [[x, y], ...way].map((q) => [q, ofDoor(shop, ...q)]), o = [];
    for (let i = 1; i < P.length; i++) {
      const u = P[i - 1][1], v = P[i][1];
      const across = Math.abs(u[0] + (v[0] - u[0]) * (-.1 - u[1]) / (v[1] - u[1]));
      if (inside(u) !== inside(v) && across < .6 && Math.max(Math.abs(u[0]), Math.abs(v[0])) < 3) {
        while (o.length && close(ofDoor(shop, ...o.at(-1)))) o.pop(); // what lay too close to the frame gives way
        for (const l of inside(u) ? [.42, -.5] : [-.5, .42]) { const w = atDoor(shop, 0, l); o.push([w.x, w.y]); }
        while (i < P.length - 1 && close(P[i][1]) && inside(P[i + 1][1]) === inside(v)) i++;
      }
      o.push(P[i][0]);
    }
    return o;
  }

  /** True while a door in the way of this step is not open yet. */
  const shutFor = (x, y, nx, ny) => DOORS.some((d) => {
    if (d.open > .62) return false;
    const u = ofDoor(d, x, y), v = ofDoor(d, nx, ny);
    return Math.abs(v[0]) < d.w * .6 && Math.abs(v[1]) < .42 && Math.abs(v[1]) < Math.abs(u[1]);
  });

  /** One moment of every door. sound(door, loud, high) is called when one starts to open and when it falls shut. */
  function swing(dt, folk, me, sound) {
    for (const d of DOORS) {
      const isAt = (p, r) => { const q = ofDoor(d, p.x, p.y); return Math.hypot(q[0], q[1] * .8) < r && Math.abs(q[0]) < .75; };
      const mine = d === shop && !me.ride && isAt(me, me.step || me.way.length ? 1.15 : .55) || d === front && me.goingIn && isAt(me, 1.3);
      const wanted = mine || folk.some((p) => !p.hidden && (p.way?.length || p.fade) && isAt(p, 1.15));
      d.hold = wanted ? .35 : Math.max(0, d.hold - dt);
      const to = d.hold > 0 ? 1 : 0, t = Math.min(dt, .04);
      if (to && d.open < .02 && !d.said) { d.said = 1; sound(d, .16, 1.7); }
      // a push, a swing, and a soft stop at either end
      d.v += ((to - d.open) * 46 - d.v * (to ? 11 : 9)) * t;
      d.open += d.v * t;
      if (d.open <= 0) { if (d.said) sound(d, .22, 1.15); d.open = d.v = d.said = 0; }
      if (d.open > 1.02) { d.open = 1.02; d.v = 0; }
      d.a = d.open * 1.62;
    }
  }
  return { DOORS, atDoor, ofDoor, home, through, shutFor, swing };
}

/** For the picture from above: an open door lies over its doorway, and behind it shows the dark of the house. Kept beside its numbers. */
export const DOOR_GLSL = `uniform vec4 doA[6],doB[6],doC[6];uniform int swung;
vec2 across(vec2 q,vec2 e,vec2 f){float k=e.x*f.y-e.y*f.x;return vec2(q.x*f.y-q.y*f.x,e.x*q.y-e.y*q.x)/k;}
bool within01(vec2 t){return t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.;}
int doorway(float H){for(int i=0;i<6;i++){if((swung>>i&1)==0)continue;vec2 t=across(pos-doA[i].xy,doA[i].zw,doB[i].xy);
 if(within01(t)&&abs(H-mix(doC[i].x,doC[i].y,t.y))<.22)return i;}return -1;}
`;
