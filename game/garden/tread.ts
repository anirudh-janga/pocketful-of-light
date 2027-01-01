// Grass and flowers part where somebody walks, and spring back behind them. Nothing else over the land ever moves.
const KEPT = 10;
const APART = 0.13; // a new print after so many units
const LASTS = 1.5; // seconds until all is still again

interface Print {
  x: number;
  y: number;
  age: number;
}

/** For the graphics chip: how far a blade at a spot is pushed, along the ground. Each print is x, y and how old it is in seconds, or less than 0. */
export const TREAD = `
uniform vec3 prints[${KEPT}];
vec2 pushed(vec2 s){vec2 sum=vec2(0);float most=0.;
 for(int i=0;i<${KEPT};i++){vec3 t=prints[i];if(t.z<0.)continue;vec2 d=s-t.xy;float l=length(d);if(l>.5)continue;
  // pressed aside at once, then back and a little beyond, as a blade springs
  float k=exp(-t.z*3.2)*cos(t.z*7.5)*(1.-smoothstep(${LASTS - 0.4},${LASTS.toFixed(1)},t.z))*exp(-l*l*16.);
  if(abs(k)>abs(most)){most=k;}sum+=d/max(l,.04)*k;}
 float n=length(sum);return n>0.?sum/n*min(n,1.):sum;}
`;

export class Tread {
  private prints: Print[] = [];
  /** Time passes, and somebody stands at x, y. */
  live(dt: number, x: number, y: number, walking: boolean): void {
    for (const p of this.prints) p.age += dt;
    this.prints = this.prints.filter((p) => p.age < LASTS);
    const last = this.prints[0];
    if (last && Math.hypot(last.x - x, last.y - y) < APART) {
      if (walking) last.age = 0;
    } else if (walking) this.prints.unshift({ x, y, age: 0 });
    this.prints.length = Math.min(this.prints.length, KEPT);
  }
  /** As the graphics chip wants it. */
  get numbers(): Float32Array<ArrayBuffer> {
    const out = new Float32Array(KEPT * 3).fill(-1);
    this.prints.forEach((p, k) => out.set([p.x, p.y, p.age], k * 3));
    return out;
  }
}
