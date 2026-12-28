# How Inkwell Railways is put together

This says how the game is built, how we want it to be built, and the names of the patterns we use.
What to build, and in which order, is in [plans/](plans/README.md). Rules for working on it are in [AGENTS.md](AGENTS.md).

**Read this first: some of it is still the aim.** [Where we are now](#where-we-are-now) says which parts exist.

## The idea in one minute

An open world: one island, a photographer, and everything worth a picture. Three things are kept apart.

| | What it is | Examples | Changes as you play | Saved |
|---|---|---|---|---|
| **The map** | A description of the island | Hills, lakes, where each house stands, train routes, seeds | Never | Comes with the game |
| **The state** | What is happening now | Where you are, the hour, what the fox is doing | All the time | Only what cannot be worked out again |
| **The picture** | What is drawn from those two | Shapes, blades of grass, shadows | Every frame | Never. It is made again |

The map is **not** state. It is the plan that the world is built from. A house on it is one line, "farmhouse, here, facing
south, seed 42", and a recipe does the rest. That is why a whole island can be a small download.

Things flow one way: **map and state in, picture out.** Drawing never changes the state, and the state never changes the map.

```mermaid
flowchart TD
  Map[(The map)] --> Loader[Loader: the squares round you]
  Hands[Mouse, keys, touch] --> Actions
  Loader --> State
  Actions --> State[(The state)]
  State -->|senses| Behaviour[Behaviour: pure functions]
  Behaviour -->|next state| State
  State --> Sizer[Sizer: how large does it look?]
  Sizer --> Workshop[Workshop: makes shapes from recipes]
  Workshop --> Store[Store: keeps and shares shapes]
  Store --> Blender[Blender: smooth change of detail]
  State -->|pose| Blender
  Blender --> Three[Three.js draws it]
  State --> Sound
  State --> Journal[Journal and album]
```

## 1. The map

One map holds the whole island. It is made in layers, and each reads only the ones before it:

**mountains and valleys → water → railway and paths → towns → trees and flowers → animals**

| Layer | What it holds | How it joins the ones before |
|---|---|---|
| Mountains and valleys | Height at every point, from rules and a few chosen shapes | The first one |
| Water | Rivers, lakes, sea | Runs downhill, fills hollows, cuts its valley and leaves banks |
| Railway and paths | Lines, stations, lanes, bridges, tunnels | Follow the valleys. A dip gets a bridge, a hill a tunnel or a cutting |
| Towns | Buildings, yards, landmarks | Stand near water and the line, on ground made level for them |
| Trees and flowers | What grows where | By height, slope, damp and distance from paths |
| Animals | Where each kind lives | By what grows there and what water is near |

- **Joins matter most.** Meadow into forest, rock into snow, lane into yard. Each pair that can meet has its own rule for how it does.
- **Chosen by hand where it counts.** Towns, landmarks and views are placed by us. Rules fill the space between.
- **Ask, do not store.** `height(x, z)` works the answer out. Only answers needed often are kept.
- **Squares.** The island is cut into squares. The loader brings in those near you, and lets go of those behind. Far squares are drawn very simply, so mountains are always there.
- **Nothing shows at the seams.** A rule may look past the edge of its square but gives the same answer whichever square asks.

## 2. The state

```ts
interface WorldState {                     // src/world/state.ts
  time: number;                            // seconds since the world began: trains and wind go by it
  hour: number;
  season: Season;
  flowing: boolean;                        // does the day go by, or is the light held?
  you: Photographer;                       // where, looking which way, on foot or aboard
}
```

Things near you that can change have a state each, of their own kind. The world keeps those beside this one, and they are not saved.

- **Worked out, not stored, where we can.** Trains keep a timetable, so the hour alone says where each one is. A windmill's sails, waves and wind are the same.
- **Far away, nothing needs a state.** An animal gets one when you come near, from its seed and the hour. It is put away when you leave.
- **Saved on your own computer:** where you are, the hour, the season and the album. The journal comes later. The save has a version number, so an old one still opens after an update.

## 3. A thing

Every object, from a lantern to a train, is described in the same way. This is the short form; all of it is in `src/core/thing.ts`.

```ts
interface Thing<State> {
  id: string;                                              // 'fox', 'farmhouse'
  name: string;
  group: string;                                           // where it is in the catalogue: 'Animals'
  size: { long?, wide?, high? };                           // metres, from the real thing, with a source
  looks?: string[];                                        // the choices: colour, age, which roof

  recipe(look, seed, level): Parts;                        // makes it, as finely as asked

  acts?: [id, name][];                                     // what it can do, by name
  start?(seed, at, index): State;
  step?(state, senses, dt): State;                         // what it does next
  where?(state, senses): Mat4;                             // where it has got to
  pose?(state, senses): Pose;                              // how it holds itself

  joins?: Hooks;                                           // where it belongs in the world
}
```

- `recipe`, `step`, `where` and `pose` are **pure functions**: what goes in decides what comes out. They know nothing about the screen, the clock on the wall or each other.
- `senses` is all it can notice: the ground, the hour, the wind, a train or you nearby.
- Abilities are **shared functions**, not parent classes. A duck is made with `walk`, `swim` and `fly`; a fox with `walk`.
- Simple things stay simple. A well has a recipe and nothing else.

How recipes gain detail, and how that is blended, is in [plans/ENGINE.md](plans/ENGINE.md).

## 4. Building the world: the lifecycle and the gate

The world is built in steps. A thing asks, in `joins`, to be told about the ones it cares for:

```ts
export const lamp: Thing = {
  id: 'lamp', name: 'Lane lantern', group: 'Round the houses', size: { high: 3.3 },
  recipe: (look, seed, level) => ({ … }),
  joins: { town(site) { for (const spot of …) site.put(spot); } },
};
```

| When | Moments |
|---|---|
| Building, in this order | `terrain`, `water`, `railway`, `town`, `plants`, `animals`, then `ready` |
| Living in it | `step`, `hour`, `wake` and `sleep` (something came near, or was left behind), `picture` |
| Changing it while you watch | `admitted`, `removed` |

- **`Site`** is what a thing is given while building. It reads the land, asks whether ground is free, and puts itself down. Each thing has dice of its own there, so letting one in never moves another.
- **The gate** is the list in `src/world/admitted.ts`. `drawing` means in the catalogue only; `world` means in the open world too. New things start as `drawing`.
- **The road of every object:** draw it, look at it in the catalogue, pass `npm test` (size, weight, detail that only adds), then change its word to `world`.
- Sound, the album and the page can listen to the same moments.

## 5. Visual oddities

Things that once looked wrong are written down in code, in `src/catalogue/oddities.ts`: what a player would see, why it happened, what stops it, which files do that, and which check would catch it. Each is a page of its own in the catalogue, running the very code that prevents it, such as a house going from coarse to fine and back.

How detail is blended:

1. A recipe marks each part with the level, 1 to 4, at which it appears, and the spot it grows out of. A finer level is the rougher one with more added at the end.
2. The sizer turns how many dots tall a thing looks into a detail between 1 and 4. Which way you look never matters.
3. The store has the finer shape made in the background, a little before it is needed, the nearest first.
4. The graphics chip slides each new part out of its spot as the detail passes its level. A shape that comes late still grows in gently.

## 6. One frame

1. **Actions.** Mouse, keys and touch become the same few actions, such as `walk`, `climb aboard`, `take picture`.
2. **State.** Everything near you takes one step.
3. **Squares.** The loader asks for what you are heading towards.
4. **Detail.** The sizer says how finely each thing should be drawn. The workshop makes a little more of what is missing.
5. **Draw.** Poses and blends go to Three.js, then the pencil outlines and colours are added.
6. **React.** Sound, the journal and the buttons answer to what happened.

## The design patterns, by name

| Pattern | Plainly | Where we use it |
|---|---|---|
| **Data-driven design** | The world is described in data, and code reads it | The map; each place's description |
| **Pipeline** | Steps in a row, each using the last | The layers of the map |
| **Procedural generation** | Rules and a seed make the details | Recipes, trees, grass, terrain |
| **Factory** | One place that knows how to make a kind of thing | `recipe` |
| **Composition over inheritance**, close to **Component** | Built from abilities, not from a family tree | `walk`, `swim`, `graze` |
| **Functional core, imperative shell** | Deciding is pure; only the outside layer changes things | `step` and `pose` inside, Three.js outside |
| **State machine** | One mood at a time, with known ways from one to another | Animals, drawbridge, a train at a station |
| **Strategy** | The same job done in ways that can be swapped | Four ways to blend; ways of walking |
| **Game Loop** and **Update Method** | The beat of the game: each thing moves on a little every frame | One frame, above |
| **Spatial Partition** | Cut the world into squares, look only at the near ones | The loader; grass today |
| **Level of Detail** | Finer when it looks larger | Sizer and blender |
| **Producer–Consumer** | One side asks for work, another does it in its own time | Sizer asks, makers build, in up to three threads |
| **Cache** and **Flyweight** | Keep what was made; let many share one | The store; blades of grass, leaves, flowers |
| **Object Pool** | Use old pieces again rather than make new ones | Squares of grass, puffs of steam |
| **Command** | A key, a button and a touch all become the same action | Actions |
| **Observer** | Something happens, and those who care are told | Sound, journal, buttons |
| **Memento** | Save just enough to come back | Saved state |
| **Adapter** | A thin layer between our world and somebody else's | Between our shapes and Three.js |
| **Dependency Injection** | A part is handed what it needs; it does not go and fetch it | `senses`; the `Site` a thing is given; the map handed to the world |

### How they connect

Following one fox from the map to the screen:

1. The **pipeline** decides that foxes live in this meadow, and writes a line of **data**.
2. You come near. **Spatial partition** brings in the square, and the fox gets a state from its seed.
3. Each beat of the **game loop**, its **state machine** picks a mood, using abilities joined by **composition**. All of it is **functional core**.
4. **Level of detail** sees that it is now 300 dots tall, and asks for a finer one.
5. **Producer–consumer** hands that to the workshop, where the **factory** makes it by **procedural generation**.
6. The **cache** keeps it. A second fox like it shares it, as a **flyweight**.
7. A blend, chosen by **strategy**, brings in the finer shape. An **adapter** gives it to Three.js.
8. You press the shutter, a **command**. The journal, an **observer**, writes down a fox.

The catalogue uses the same steps from 3 on. It has no map: it asks for the fox by name.

### Patterns we avoid

| Pattern | Why not |
|---|---|
| **Deep inheritance** | A duck walks, swims and flies. No family tree fits |
| **Singleton**, one shared thing that everybody reaches for | In the first game it was why only one place could exist at a time |
| **Entity Component System** | Made for thousands of thinking things. We have dozens near you, and grass lives on the graphics chip |
| A pattern for its own sake | Use one when it makes the code easier to read or change |

### Where we bend the rules

- Busy code may change its own state in place, because making new objects every frame causes small stutters. It must still give the same answer.
- Grass, leaves, flowers and waves have no state each. The graphics chip works them out from the time.
- A class is fine for one-off machinery with a life of its own, such as the store or the camera.

## Frameworks

| Choice | Decision | Why |
|---|---|---|
| [Three.js](https://threejs.org) | **Yes** | It draws, and handles lights, shadows and cameras. We already use it |
| Our own small engine on top | **Yes** | Map, detail, behaviour and the pencil look are what make this game itself |
| TypeScript and Vite | **Yes** | Mistakes caught early; quick to build |
| Unity, Godot | No | We would build everything again, and their web versions are heavy to load |
| Babylon.js | No | Good, but little gained for the cost of moving |
| Our own graphics layer | No | Years of work that others have done |
| A physics engine | No | Walking, boats and trains need only simple rules |
| WebGPU | Later | Our grass, water and outlines would have to be written again |

Only the outside layer may import Three.js. Shapes from recipes are plain lists of numbers, so they can be made in the background and tested
without a browser, and so that a move to something else would touch one layer.

## Folders

```
src/lib/        numbers, dice, matrices. Knows nothing of the game
src/core/       what a shape and a thing are; the lifecycle; the registry and the gate
src/map/        the plan of the land: terrain, streams, railway, colours. Numbers only
src/abilities/  roam, legs, float: shared by things
src/things/     one description for each object: size, looks, recipe, acts, step, pose, joins
src/world/      the world being built and lived in; the state; the timetable; who is let in
src/detail/     sizer, store, and the makers that work in the background
src/style/      the art style by itself: light, sky, pencil, surfaces, grass, water. Needs only Three.js and lib
src/draw/       draws our world in that style: crowd, land, water, and how much this machine can draw
src/player/     hands, looking with the mouse, walking, camera, pictures, album
src/sound/      what you hear
src/page/       the sheets that open over the world
src/catalogue/  every thing, one at a time, and the oddities
src/main.ts     puts them together
legacy/         sketches: simpler drawings in JavaScript, for the catalogue only, until each is drawn in detail
maps/           the places of the first game, kept as numbers
```

`test/project.ts` holds the list of which folder may use which, and fails if one breaks it.

## Where we are now

| Part | Today |
|---|---|
| Map | One valley, Firnmere, 360 units across. A map is a value handed to whoever needs it, so two can exist at once |
| Squares | Grass and ground. Things are not loaded square by square yet; the whole valley is built at the start |
| State | Pure, and saved on your computer with a version number |
| Things | Nineteen drawn in detail. The 182 sketches are looked at in the catalogue, and nothing else may use them |
| Detail | Four levels, blended, for every new thing |
| Layers | Mountains, water, railway and lanes are made by the map; homes, plants and animals by things, through the lifecycle |
| Actions | Walk, look, zoom, ride, take a picture |
| Art style | By itself in `src/style/`, guarded by rules and by pictures. See its [README](src/style/README.md) |
| Not built yet | Loading things by squares, the journal, boats, and letting go of shapes you have left behind |

## Getting there

1. ~~TypeScript, the `Thing` pattern, the detail engine, a map that is handed over.~~ Done in [the demo](plans/DEMO.md).
2. **Objects, one at a time:** drawn again in the catalogue with more detail, then let in.
3. **Squares** for everything, so that the world can be larger than what is built at the start.
4. **One map.** The seven kept places are set down on it, and the country between them is made. See [the island](plans/ISLAND.md).
5. The railway across it ([Railway](plans/RAILWAY.md)).

## How we know it works

- The map: water runs downhill, every door can be reached, and two squares agree along their edge. No browser needed.
- Behaviour: a day in the life of a fox, run in a moment, never leaves its foot in a lake.
- The same seed gives the same thing, always.
- Folders import only what they are allowed to. `npm test` fails if not.
- When a part is moved and should look the same, pictures before and after are compared dot for dot.
