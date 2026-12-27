# How Inkwell Railways is put together

This says how the game is built, how we want it to be built, and the names of the patterns we use.
What to build, and in which order, is in [plans/](plans/README.md). Rules for working on it are in [AGENTS.md](AGENTS.md).

**Read this first: much of it is the aim, not today.** [Where we are now](#where-we-are-now) says which parts exist.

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
interface World {
  hour: number;
  photographer: Photographer;             // where, looking which way, on foot, aboard or rowing
  things: Map<ThingId, ThingState>;       // only for things near you that can change
}
```

- **Worked out, not stored, where we can.** Trains keep a timetable, so the hour alone says where each one is. A windmill's sails, waves and wind are the same.
- **Far away, nothing needs a state.** An animal gets one when you come near, from its seed and the hour. It is put away when you leave.
- **Saved on your own computer:** where you are, the hour, settings, album and journal. The save has a version number, so an old one still opens after an update.

## 3. A thing

Every object, from a shell to a train, is described in the same way. Only `id` and `recipe` are always needed.

```ts
interface Thing<Look, State, Pose> {
  id: string;                                              // 'fox', 'farmhouse'
  size: Metres;                                            // from the real thing, with a source
  looks: Look[];                                           // the choices: colour, age, which roof

  recipe(look: Look, seed: number, level: Level): Shape;   // makes it, as finely as asked

  acts?: Act[];                                            // what it can do, by name
  start?(seed: number, hour: number): State;
  step?(state: State, senses: Senses, dt: number): State;  // what it does next
  pose?(state: State): Pose;                               // how it holds itself
}
```

- `recipe`, `step` and `pose` are **pure functions**: what goes in decides what comes out. They know nothing about the screen, the clock on the wall or each other.
- `senses` is all it can notice: the ground, the hour, the wind, a train or you nearby.
- Abilities are **shared functions**, not parent classes. A duck is made with `walk`, `swim` and `fly`; a fox with `walk`.
- Simple things stay simple. A well has a recipe and nothing else.

How recipes gain detail, and how that is blended, is in [plans/ENGINE.md](plans/ENGINE.md).

## 4. One frame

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
| **Producer–Consumer** | One side asks for work, another does it in its own time | Sizer asks, workshop makes, in a second thread |
| **Cache** and **Flyweight** | Keep what was made; let many share one | The store; blades of grass, leaves, flowers |
| **Object Pool** | Use old pieces again rather than make new ones | Squares of grass, puffs of steam |
| **Command** | A key, a button and a touch all become the same action | Actions |
| **Observer** | Something happens, and those who care are told | Sound, journal, buttons |
| **Memento** | Save just enough to come back | Saved state |
| **Adapter** | A thin layer between our world and somebody else's | Between our shapes and Three.js |
| **Dependency Injection** | A part is handed what it needs; it does not go and fetch it | `senses`; the way places are given the engine today |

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
| **Singleton**, one shared thing that everybody reaches for | It is why only one place can exist at a time today |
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

Only the outside layer may import Three.js. Shapes from recipes are plain lists of numbers, so they can be made in a second thread and tested
without a browser, and so that a move to something else would touch one layer.

## Folders we are heading for

```
src/map/        the layers, the squares and the loader. Numbers only
src/things/     one file for each object: size, looks, recipe, acts, step, pose
src/abilities/  walk, swim, graze, float… shared by things
src/state/      the world now, saving and opening it
src/detail/     sizer, workshop, store
src/draw/       the only folder that knows Three.js: blender, grass, water, sky, outlines
src/player/     actions, camera, album, journal, buttons
src/sound/      what you hear
src/catalogue/  every thing, one at a time
```

Imports go one way: `things` and `abilities` know nothing of the rest; `map`, `state` and `detail` do not know how things are drawn; `draw`, `player` and `sound` sit on top.

## Where we are now

| Part | Today |
|---|---|
| Map | Seven places, each described in its own `land.js`, 300 by 250 units. Layers are made in the right order, but for one place at a time |
| One place at a time | Which place it is, is settled when the page loads, and its homes, trees and heights are shared by every file. This is the largest thing to change |
| Squares | Grass only |
| State | The album, the journal and settings are saved. Moving things mostly work from the time, but some keep a state hidden inside the drawing code |
| Things | Each has a drawing function of its own, in files shared with others like it. Buildings, animals, boats and trains are each made in a different way |
| Acts | Animals have named acts, in `lives.js`. The catalogue uses them |
| Detail | Grass, flowers and trees change with distance. All else is one shape |
| Language | JavaScript |

[AGENTS.md](AGENTS.md) lists the files as they are.

## Getting there

A little at a time, with the game playable on `main` throughout.

1. Readable lines and TypeScript ([Code 1 and 2](plans/CODE.md)).
2. The `Thing` pattern and the detail engine, on one farmhouse, then the fox ([Engine 1 to 4](plans/ENGINE.md)).
3. **A place becomes a value that is handed over**, not something every file reaches for. Then two can exist at once.
4. **One map.** The seven places are set down on it, and the country between them is made.
5. **Squares** for everything, so you can walk from one town to the next without a break.
6. The railway across it ([Railway](plans/RAILWAY.md)), which needs the one map first.
7. Every other thing moves to the pattern when it is next worked on, not before.

Steps 3 to 5 need a plan of their own, with stories and checks, before any code.

## How we know it works

- The map: water runs downhill, every door can be reached, and two squares agree along their edge. No browser needed.
- Behaviour: a day in the life of a fox, run in a moment, never leaves its foot in a lake.
- The same seed gives the same thing, always.
- Folders import only what they are allowed to. `npm test` fails if not.
- When a part is moved and should look the same, pictures before and after are compared dot for dot.
