import * as THREE from 'three';
import { coverOf } from '../map/colours.ts';
import type { Store } from '../detail/store.ts';
import type { World } from '../world/world.ts';
import { Crowd } from './crowd.ts';
import type { Drawn } from './crowd.ts';
import { fieldOf, groundMesh, mountainMesh } from './ground.ts';
import { Meadow, Mirror, Painter, Sky, fieldPictures, light, plainRenderer, setSeason } from '../style/index.ts';
import type { FieldPictures } from '../style/index.ts';
import { iceOn, towards } from '../world/weather.ts';
import { CALM } from '../core/thing.ts';
import type { Year } from '../core/thing.ts';
import { Smoke } from './smoke.ts';
import { Turns } from './turns.ts';
import { waterOf } from './water.ts';
const PASSING = 25; // units
const SMALLEST = 1.75; // dots a thing has to have in the lake's picture
// Draws the world. It reads the world and never changes it.
export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly sky: Sky;
  readonly crowd: Crowd;
  readonly painter: Painter;
  readonly meadow: Meadow;
  readonly mirror: Mirror;
  /** whether the wide shadows and the reflection are drawn by turns */
  readonly turns = new Turns();
  /** what the last frame had to draw beside the view itself: for `?pace` */
  extra: 'shadows' | 'lake' | 'both' | 'a new shape' | 'nothing' = 'nothing';
  /** whether you look out of the train from within */
  inside = false;
  /** whether you are on the train at all */
  riding = false;
  private spares = false;
  /** parts left out, to find out what each costs (trial.ts) */
  readonly without = new Set<'grass' | 'things' | 'shadows' | 'water'>();
  private readonly world: World;
  /** over the chimneys */
  smoke: Smoke;
  private readonly store: Store;
  private ground: THREE.Group;
  private pictures: FieldPictures;
  /** the season on the ground now, and the ice on the lake; they slide towards what the world says */
  readonly year: Year;

  constructor(canvas: HTMLCanvasElement, world: World, store: Store) {
    this.world = world;
    this.store = store;
    this.year = { season: world.state.season, ice: this.cold() };
    this.renderer = plainRenderer(canvas);
    this.sky = new Sky(this.scene);
    this.painter = new Painter(this.renderer);
    const cover = coverOf(world.land);
    this.pictures = fieldPictures(fieldOf(world.land), cover);
    this.ground = groundMesh(world.land, cover, this.pictures);
    const water = waterOf(world.land, this.pictures);
    this.crowd = new Crowd(store);
    this.meadow = new Meadow(this.scene, fieldOf(world.land), this.pictures);
    this.mirror = new Mirror(this.renderer, water.box);
    this.scene.add(this.ground, mountainMesh(world.land), water.group, this.crowd.group);
    this.smoke = this.kindle();
  }

  private kindle(): Smoke {
    const smoke = new Smoke(this.world.beings.map(({ thing, placement }) => ({ ...placement, thing })));
    this.scene.add(smoke.mesh);
    return smoke;
  }

  /** After something was let in that levels the ground it stands on. */
  relay(): void {
    this.meadow.relay();
    this.smoke.forget();
    this.smoke = this.kindle();
    const cover = coverOf(this.world.land);
    const next = fieldPictures(fieldOf(this.world.land), cover);
    for (const k of ['tH', 'tCol', 'tMap', 'tEdge', 'tKept'] as const) {
      this.pictures[k].value.dispose();
      this.pictures[k].value = next[k].value;
    }
    this.scene.remove(this.ground);
    this.ground.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.ground = groundMesh(this.world.land, cover, this.pictures);
    this.scene.add(this.ground);
  }

  /** Spares a machine with less to give: far shadows and reflections are drawn with less detail, and by turns. */
  spare(on: boolean): void {
    this.spares = this.crowd.rough = this.mirror.rough = on;
    this.painter.whole = !on;
    light.uShadeFine.value = on ? 2 : 4;
  }

  private cold(): number {
    const { season, day, hour } = this.world.state;
    return iceOn(season, day + hour / 24);
  }

  /** Slides the year on by the shorter way round. */
  private turnYear(dt: number): void {
    const { year } = this;
    const goal = this.world.state.season;
    const way = ((((goal - year.season) % 4) + 6) % 4) - 2;
    year.season = (year.season + Math.sign(way) * Math.min(Math.abs(way), dt * 0.6) + 4) % 4;
    year.ice = towards(year.ice, this.cold(), dt * 0.6);
    setSeason(year.season, year.ice);
  }

  /** Whether a train goes by so near that you see its shadow run. From a seat inside, it lies beside you, in the fine picture. */
  private rolling(cam: THREE.PerspectiveCamera): boolean {
    const { x, z, speed } = this.world.senses().rail(0);
    return speed > 0 && !this.inside && Math.hypot(x - cam.position.x, z - cam.position.z) < PASSING;
  }

  draw(cam: THREE.PerspectiveCamera, dt: number, size: { w: number; h: number }): void {
    const { year, world: { state, beings } } = this;
    light.uTime.value = state.time;
    this.turnYear(dt);
    this.sky.set(state.hour, year.season);
    this.sky.follow(cam.position);
    this.turns.lake = this.mirror.spare = this.spares;
    this.turns.shades = this.spares || this.riding; // on a ride the whole valley goes by, which is the most there is to draw
    this.crowd.lake = this.mirror.level(cam) === null ? null : this.mirror.box;
    this.crowd.speck = (SMALLEST * size.h) / this.mirror.high;
    this.crowd.draw(drawn(beings, year, state), cam, size.h, dt);
    light.uHomes.value = this.crowd.homely;
    this.smoke.update(state.hour, state.season, dt);
    this.meadow.update(cam);
    const { without } = this;
    if (without.has('grass')) this.meadow.hide();
    this.crowd.group.visible = !without.has('things');
    if ((this.turns.shades || this.crowd.sending) && this.crowd.group.visible) this.crowd.send(this.renderer, cam);
    const due = this.turns.next(cam, light.uSun.value, this.rolling(cam));
    const lake = due.water && this.crowd.lake !== null;
    this.extra = this.crowd.busy ? 'a new shape' : due.shade ? (lake ? 'both' : 'shadows') : lake ? 'lake' : 'nothing';
    this.sky.due(due.shade && !without.has('shadows'), !without.has('shadows'));
    if (!without.has('water')) this.mirror.update(this.scene, cam, !due.water);
    this.painter.render(this.scene, cam, { ...size, lamp: this.sky.now.lamp });
  }

  /** When every shape asked for has been made and taken in, before the curtain goes up. */
  async settled(): Promise<void> {
    await this.store.settled();
    this.crowd.welcome();
  }
}

function* drawn(beings: World['beings'], year: Year, { hour, season }: World['state']): Generator<Drawn> {
  for (const b of beings) {
    const { look, seed, index } = b.placement;
    const about = b.thing.about?.(look, year);
    if (about === 0) continue;
    if (b.thing.pose && !b.pose) b.pose = restPose(b);
    yield { thing: b.thing, look, seed, at: b.at, pose: b.pose, about, lights: b.thing.lights?.(index, hour, season) };
  }
}
/** How a sleeping animal is held: as it would be on waking. */
function restPose(b: World['beings'][0]): World['beings'][0]['pose'] {
  const p = b.placement;
  return b.thing.pose!(b.thing.start?.(p.seed, p.at, p.index), CALM);
}
