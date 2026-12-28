# How Pocketful of Light is put together

This says how the game is built, how we want it to be built, and the names of the patterns we use.
What to build, and in which order, is in [plans/](plans/README.md). Rules for working on it are in [AGENTS.md](AGENTS.md).

It describes the game **as it is today**, which is one valley. What we want and do not have yet is marked **Aim**, and listed under
[What is not built yet](#what-is-not-built-yet).

## The idea in one minute

An open world: one island, a photographer, and everything worth a picture. Three things are kept apart.

| | What it is | Examples | Changes as you play | Saved |
|---|---|---|---|---|
| **The map** | A description of the island | Hills, lakes, where each house stands, train routes, seeds | Never | Comes with the game |
| **The state** | What is happening now | Where you are, the hour, what the fox is doing | All the time | Only what cannot be worked out again |
| **The picture** | What is drawn from those two | Shapes, blades of grass, shadows | Every frame | Never. It is made again |

The map is **not** state. It is the plan that the world is built from: a lane is a line with a number of homes along it, a stream is its
course and its width. Rules and recipes do the rest. That is why a whole island can be a small download.

Things flow one way: **map and state in, picture out.** Drawing never changes the state, and the state never changes the map.

```mermaid
flowchart TD
  Plan[(The map: src/map/firnmere.ts)] --> Land[Land: heights, streams, railway, lanes]
  Land --> Site[Site: things put themselves down]
  Gate[The gate: who is let in] --> Site
  Site --> World[World: every thing, and the state]
  Hands[Mouse, keys, touch] --> You[The photographer]
  You --> World
  World -->|senses| Behaviour[step, where, pose: pure functions]
  Behaviour -->|next state| World
  World --> Crowd[Crowd: how large does each look?]
  Crowd -->|asks for a finer shape| Store[Store: keeps and shares shapes]
  Store --> Maker[Makers: recipes, in the background]
  Maker --> Store
  Store --> Crowd
  Crowd --> Painter[Painter: the art style, with Three.js]
  World --> Sound
```

## 1. The map

A map is a value, a `MapPlan` (`src/map/types.ts`), handed to whoever needs it. Two can exist at once. Today there is one, Firnmere.
It is built up in layers, and each reads only the ones before it:

**mountains → water → railway → lanes → towns → trees and flowers → animals**

| Layer | How it joins the ones before | Made by |
|---|---|---|
| Mountains and valleys | The first one: a height for every point, from rules and a few chosen shapes | The map |
| Water | Runs downhill, cuts its bed and leaves banks | `src/map/streams.ts` |
| Railway | Keeps to slopes and curves a real train could manage, on banks and in cuttings. It crosses streams by bridges | `src/map/railway.ts` |
| Lanes | Laid on the ground, with a footbridge where one meets a stream | `src/map/land.ts` |
| Towns | Homes stand beside the lanes, clear of water and rails, on ground made level for them | Things |
| Trees and flowers | By height, slope, damp and distance from lanes | Things |
| Animals | Where there is grass or water for them | Things |

- **Worked out once, at the start.** `Land` turns the plan into a grid with a spot every 0.625 units (about 2 metres): the height, and how far it is to water, rails, lanes and homes. After that anybody can ask `land.at(x, z)`.
- **Chosen by hand where it counts.** The lake, streams, lanes, station and views are placed by us. Rules fill the space between.
- **Joins matter most.** Meadow into forest, rock into snow, lane into grass. Each has a rule for how it does.
- **Aim: squares.** The island will be cut into squares. Those near you are brought in, those behind are let go, and far ones are drawn very simply, so mountains are always there. A rule must give the same answer whichever square asks, so that no seam shows.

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

Things that move, such as a cow or a train, have a state each, of their own kind. The world keeps those beside this one, and they are not saved.

- **Worked out, not stored, where we can.** Trains keep a timetable (`src/world/timetable.ts`), so the time alone says where each one is. Wind and waves are the same.
- **Far away, nothing moves on.** An animal wakes when you are within 75 units, starting from its seed. Beyond 90 it stops where it is, and goes on from there when you return. Trains are always awake.
- **Saved on your own computer:** the state above, and the album. The save has a version number: one made by a version that no longer fits is set aside, and you start afresh.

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

- `recipe`, `step`, `where` and `pose` are **pure functions**: what goes in decides what comes out. They know nothing about the screen or each other.
- `senses` is all it can notice: the ground, where it is dry, the time and the hour, the railway, and you.
- Abilities are **shared functions**, not parent classes. They are in `src/abilities/`: `roam` (wander, graze, look, notice you), `legs` (walk without sliding) and `float`. A cow uses the first two.
- Simple things stay simple. A boulder has a recipe and a place, and nothing else.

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
- Any other part of the game can listen to the same moments. Today the page does, to learn when something was let in. Nothing listens to `picture` yet; the journal will.
- Adding `?gate` to the address of the game shows the list, to let things in and out while you watch.

## 5. Visual oddities

Things that once looked wrong are written down in code, in `src/catalogue/oddities.ts`: what a player would see, why it happened, what stops it, which files do that, and which check would catch it. Each is a page of its own in the catalogue, running the very code that prevents it, such as a house going from coarse to fine and back.

How detail is blended:

1. A recipe marks each part with the level, 1 to 4, at which it appears, and the spot it grows out of. A finer level is the rougher one with more added at the end.
2. The sizer turns how many dots tall a thing looks into a detail between 1 and 4. Which way you look never matters.
3. The store has the finer shape made in the background, a little before it is needed, the nearest first.
4. The graphics chip slides each new part out of its spot as the detail passes its level. A shape that comes late still grows in gently.

## 6. One frame

In this order, from `src/main.ts`:

1. **Wishes.** Mouse, keys and touch become the same few wishes and orders: walk, look, zoom, get on, take a picture (`src/player/hands.ts`, `gaze.ts`).
2. **You** move, on foot or with the train (`photographer.ts`, `walk.ts`).
3. **The world** takes one step: time, the hour, then everything that is awake.
4. **The camera** is put where your eyes are, or outside the train.
5. **Drawing.** Sky and season first. The crowd works out how large each thing looks, asks for finer shapes and takes in up to three new ones. Then the grass, reflections, the picture, and its pencil lines.
6. **Sound** follows where you are and the hour. The words on the buttons are looked at five times a second.

`src/draw/pace.ts` watches how long frames take, and draws less if they are slow.

## The design patterns, by name

| Pattern | Plainly | Where we use it |
|---|---|---|
| **Data-driven design** | The world is described in data, and code reads it | The map; `Thing` |
| **Pipeline** | Steps in a row, each using the last | The layers of the map |
| **Procedural generation** | Rules and a seed make the details | Recipes, trees, grass, terrain |
| **Factory** | One place that knows how to make a kind of thing | `recipe` |
| **Composition over inheritance**, close to **Component** | Built from abilities, not from a family tree | `src/abilities/`: roam, legs, float |
| **Functional core, imperative shell** | Deciding is pure; only the outside layer changes things | `step` and `pose` inside, Three.js outside |
| **State machine** | One mood at a time, with known ways from one to another | The moods of an animal, in `roam` |
| **Strategy** | The same job done in ways that can be swapped | The recipe of each thing; the ways to look at a train |
| **Game Loop** and **Update Method** | The beat of the game: each thing moves on a little every frame | One frame, above |
| **Spatial Partition** | Cut the world into squares, look only at the near ones | Tiles of ground and grass, and the squares `Site` uses to find free ground. **Aim:** everything |
| **Level of Detail** | Finer when it looks larger | `src/detail/sizer.ts` decides, the crowd draws |
| **Producer–Consumer** | One side asks for work, another does it in its own time | Sizer asks, makers build, in up to three threads |
| **Cache** and **Flyweight** | Keep what was made; let many share one | The store; blades of grass, leaves, flowers |
| **Object Pool** | Use old pieces again rather than make new ones | Tiles of grass; the lists of what to draw, filled again each frame |
| **Command** | A key, a button and a touch all become the same action | `Orders` in `src/player/hands.ts` |
| **Observer** | Something happens, and those who care are told | The lifecycle; the store telling the crowd that a shape is ready |
| **Memento** | Save just enough to come back | `save` and `restore` in `src/world/state.ts` |
| **Adapter** | A thin layer between our world and somebody else's | Between our shapes and Three.js |
| **Dependency Injection** | A part is handed what it needs; it does not go and fetch it | `senses`; the `Site` a thing is given; the map handed to the world |

### How they connect

Following one cow from the map to the screen:

1. The **pipeline** has made the land, by the time the `animals` moment comes. The **lifecycle**, an **observer**, tells the cow, and it puts itself down in a meadow.
2. You come near. It wakes, and gets a state from its seed.
3. Each beat of the **game loop**, its **state machine** picks a mood, using abilities joined by **composition**. All of it is **functional core**.
4. **Level of detail** sees that it is now 300 dots tall, and asks for a finer one.
5. **Producer–consumer** hands that to a maker, where the **factory** makes it by **procedural generation**.
6. The **cache** keeps it. Other cows like it share it, as a **flyweight**.
7. The new parts grow in as you come closer. An **adapter**, the crowd, gives them to Three.js.
8. You press the shutter, a **command**. The album keeps the picture, and which things were in it.

The catalogue uses the same steps from 3 on. It has no map: it asks for the cow by name.

### Patterns we avoid

| Pattern | Why not |
|---|---|
| **Deep inheritance** | A duck walks, swims and flies. No family tree fits |
| **Singleton**, one shared thing that everybody reaches for | In the first game it was why only one place could exist at a time |
| **Entity Component System** | Made for thousands of thinking things. We have dozens, and grass lives on the graphics chip |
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
maps/           the places of the first game, kept as numbers. Nothing reads them yet
style.html      the art style on one small scene; catalogue.html is the catalogue, index.html the game
test/           checks that need no browser
check/          checks in a real browser, and the kept pictures of the art style
```

`test/project.ts` holds the list of which folder may use which, and fails if one breaks it.

## What is not built yet

| Part | Today | Aim |
|---|---|---|
| Map | One valley, 360 units (about 1 km) across | One island, with the seven kept places on it |
| Squares | The whole valley is built at the start. Only ground and grass are in tiles | Everything is brought in and let go by squares |
| Shapes | The store keeps all it has made | It has a total, and lets go of the oldest |
| Trains | One, on one loop, and `src/player/photographer.ts` knows it by name | A network, where a new train is one new file |
| Things | Those marked "in the world" in [the catalogue's list](plans/CATALOGUE.md) | The sketches, drawn in detail and let in one by one |
| Player | Walk, look, zoom, ride, take pictures, keep an album | Boats, a journal, the island map |

## Getting there

1. ~~TypeScript, the `Thing` pattern, the detail engine, a map that is handed over.~~ Done in [the demo](plans/DEMO.md).
2. **Objects, one at a time:** drawn again in the catalogue with more detail, then let in.
3. **Squares** for everything, so that the world can be larger than what is built at the start.
4. **One map.** The seven kept places are set down on it, and the country between them is made. See [the island](plans/ISLAND.md).
5. The railway across it ([Railway](plans/RAILWAY.md)).

## How we know it works

- The map: water runs downhill, the line is no steeper or tighter than a real one, and every home and view can be reached on foot (`test/map.ts`, `test/world.ts`).
- Behaviour: an animal wanders for half an hour in a moment. It stays near home, keeps out of the water, and its feet do not slide (`test/animals.ts`).
- The ride is smooth (`test/ride.ts`), and the art style is as agreed (`test/style.ts`, `check/style.cjs`).
- The same seed gives the same thing, always.
- Folders import only what they are allowed to. `npm test` fails if not.
- When a part is moved and should look the same, we compare pictures before and after, dot for dot.
- The files and folders named in this document, `AGENTS.md` and `README.md` exist (`test/project.ts`).
