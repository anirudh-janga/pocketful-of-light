import { BUILDING, Lifecycle } from '../core/lifecycle.ts';
import type { Gate, Registry } from '../core/registry.ts';
import { METRES } from '../core/thing.ts';
import type { Placement, Pose, Senses, Thing, Voice, Wish, Year } from '../core/thing.ts';
import type { Mat4 } from '../lib/matrix.ts';
import type { Land } from '../map/land.ts';
import { Site } from './site.ts';
import { trainAt } from './timetable.ts';
import { DAY, turnTo } from './state.ts';
import { turning, turnOn } from './turning.ts';
import type { Turning } from './turning.ts';
import type { Season, WorldState } from './state.ts';
// The open world: it tells every admitted thing as the world is built, and then gives a
// life to whatever is near you. It knows nothing about how anything looks.
export interface Being {
  thing: Thing;
  placement: Placement;
  /** where it is now, and how its parts are held */
  at: Mat4;
  pose: Pose | null;
  state: unknown;
  awake: boolean;
}

/** An animal or a bell, as it is heard. */
export interface Caller { id: string; voice: Voice | null; x: number; y: number; z: number }
export const callerOf = ({ thing, placement, at }: Being): Caller => {
  const voice = thing.voice?.(placement.look) ?? null;
  return { id: thing.id, voice, x: at[12], y: at[13] + (voice?.high ?? 0), z: at[14] };
};

const WAKE = 75; // units: nearer than this it has a life of its own
const SLEEP = 90;

export class World {
  readonly land: Land;
  readonly site: Site;
  readonly life = new Lifecycle();
  readonly registry: Registry;
  readonly gate: Gate;
  state: WorldState;
  beings: Being[] = [];
  /** on the way to another hour */
  private turning: Turning | null = null;
  /** where everybody who moves about was at the start of this step */
  private movers: readonly Mat4[] = [];

  constructor(land: Land, registry: Registry, gate: Gate, state: WorldState) {
    this.land = land;
    this.registry = registry;
    this.gate = gate;
    this.state = state;
    this.site = new Site(land);
  }

  build(): this {
    for (const t of this.registry.all()) if (t.joins && this.gate.admits(t.id)) this.life.register(t.id, t.joins);
    for (const phase of BUILDING) {
      for (const who of this.life.listeners(phase)) this.life.tell(phase, this.site.as(who), who);
    }
    this.beings = this.site.placed.map((p) => this.born(p));
    this.life.tell('ready', { world: this });
    return this;
  }

  private born(placement: Placement): Being {
    return { thing: this.registry.get(placement.thing), placement, at: placement.at, pose: null, state: null, awake: false };
  }

  /** Lets a thing in while you watch. It hears of every step of the building it missed. */
  admit(id: string): void {
    const t = this.registry.get(id);
    if (!t.joins || this.beings.some((b) => b.thing === t)) return;
    this.gate.set(id, 'world');
    this.life.register(id, t.joins);
    for (const phase of BUILDING) this.life.tell(phase, this.site.as(id), id);
    this.beings.push(...this.site.placed.filter((p) => p.thing === id).map((p) => this.born(p)));
    this.life.tell('admitted', { world: this, id });
  }

  remove(id: string): void {
    this.gate.set(id, 'drawing');
    this.life.forget(id);
    this.site.clear(id);
    this.beings = this.beings.filter((b) => b.thing.id !== id);
    this.life.tell('removed', { world: this, id });
  }

  /** Where a bird can sit: near the top of every tree that is let in. */
  treetops(): { x: number; y: number; z: number }[] {
    return this.beings.filter((b) => b.thing.group === 'Trees and bushes').map(({ at, thing }) => {
      const tall = ((thing.size.high ?? 0) / METRES) * Math.hypot(at[4], at[5], at[6]);
      return { x: at[12], y: at[13] + tall * 0.85, z: at[14] };
    });
  }

  /** Everything with a voice that is awake and out at this time of year. */
  callers(year: Year): Caller[] {
    return this.beings.filter((b) => b.awake && b.thing.voice && (b.thing.about?.(b.placement.look, year) ?? 1) > 0.5).map(callerOf);
  }

  senses(): Senses {
    const { land, state } = this;
    const { you } = state;
    return {
      time: state.time, hour: state.hour, season: state.season, sound: state.sound, visitor: you.aboard ? null : [you.x, you.z], act: '',
      ground: (x, z) => land.at(x, z),
      dry: (x, z) => land.inside(x, z) && this.site.open(x, z, 0.9),
      free: (x, z) => this.site.free(x, z, 0.05), lake: land.map.lake, others: this.movers,
      rail: (back) => trainAt(land.railway, state.time, back),
    };
  }

  step(dt: number, eye: readonly [x: number, z: number]): void {
    const s = this.state;
    const before = Math.floor(s.hour);
    s.time += dt;
    if (this.turning) this.turning = turnOn(s, this.turning, dt);
    else if (s.flowing) turnTo(s, (s.hour + (dt * 24) / DAY) % 24);
    this.movers = this.beings.filter((b) => b.awake && b.thing.step).map((b) => b.at);
    const senses = this.senses();
    for (const b of this.beings) {
      if (!b.thing.start) continue;
      const gap = Math.hypot(b.at[12] - eye[0], b.at[14] - eye[1]);
      const always = !!b.thing.where && !b.thing.step; // a train is somewhere even when nobody looks
      if (!b.awake && (always || gap < WAKE)) this.wake(b);
      else if (b.awake && !always && gap > SLEEP) this.sleep(b);
      if (!b.awake) continue;
      if (b.thing.step) b.state = b.thing.step(b.state, senses, dt);
      if (b.thing.where) b.at = b.thing.where(b.state, senses);
      b.pose = b.thing.pose?.(b.state, senses) ?? null;
    }
    this.life.tell('step', { world: this, dt });
    const now = Math.floor(s.hour);
    if (now !== before) this.life.tell('hour', { world: this, hour: now });
  }

  /** You do something with it, or call it from further away. */
  use(b: Being, from: 'near' | 'far' = 'near'): void {
    const { use } = b.thing;
    if (!use) return;
    const next = from === 'near' ? use.act(b.state) : use.call?.(b.state);
    if (next !== undefined) b.state = next;
    if (use.wish && from === 'near') this.grant(use.wish);
    if (from === 'near') this.life.tell('used', { world: this, being: b });
  }
  /** Does what was asked of the world as a whole. */
  grant(wish: Wish): void {
    const { state } = this;
    if (wish === 'hour') this.turning = turning(state.hour, this.turning);
    else if (wish === 'season') state.season = ((state.season + 1) % 4) as Season;
    else if (wish === 'sound') state.sound = !state.sound;
    this.life.tell('granted', { world: this, wish });
  }

  private wake(b: Being): void {
    const p = b.placement;
    b.awake = true;
    b.state ??= b.thing.start?.(p.seed, p.at, p.index);
    this.life.tell('wake', { world: this, being: b });
  }
  private sleep(b: Being): void {
    b.awake = false; // it holds still where it is, and goes on from there when you come back
    this.life.tell('sleep', { world: this, being: b });
  }
}
