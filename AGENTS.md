# Working on Pocketful of Light

An open world game: you explore a hand-drawn island, on foot and by train, and see it from all kinds of places.
It is a web game in TypeScript with Three.js, for desktop browsers first; tablets and phones work too.
This file says how the game is built and the rules for working on it. Keep it true: change it in the same pull request as the code.

- [The work](#the-work) · [The game](#the-game-in-rules-that-do-not-change) · [Based in reality](#based-in-reality)
- [Ten rules for each story](#ten-rules-for-each-story) · [Measuring movement](#measuring-movement)
- [How it is built](#how-it-is-built) · [Detail](#detail-the-closer-you-look-the-more-there-is) · [Folders](#folders) · [Writing code](#writing-code)
- [Checking your work](#checking-your-work) · [Screens and speed](#screens-input-and-speed) · [Pull requests](#pull-requests)

## The work

**What to build next is in `POL.json`**: the first open story, in order. Read the last of `plan.decisions` first: since 31 December 2026 the map does not grow until Anirudh says so. It is the plan of record since 30 December 2026.
Read `plan.context` in it first. It holds the direction Anirudh set, which wins over any older brief:

- **Learn from real things.** Pictures, film, and how they work: the rods of an engine, the flow of a river.
- **One object at a time, and the catalogue first.** Study it, write down how it works, draw it, and try its movement and physics in the
  catalogue until they are right. Only then let it into the world, as a step of its own, and watch it there with the land, wind and
  water. Check the frame time, publish. The story ends in the game.
- **Smooth, always.** No choppiness and no jank, on an iPhone, an iPad and a Mac. If a thing is too heavy, make it lighter or leave it out.
- **Cute and cozy, not realistic.** Real things say how it is built and moves; charm decides how it looks.
- **Comfortable,** with finely tuned natural sound.
- **Agents decide.** Anirudh looks in from time to time and says what looks odd. That goes ahead of the next story: first a check that
  shows it, then the mend, then word that it is live.

### Working autonomously

- Choose what best meets the story's checks, by the rules of the game below. Between equals, take the simpler one that can be undone.
  Say in the pull request what was chosen and why.
- Open the pull request, and merge it when everything passes. Then take the next open story.
- **Mark the work in `POL.json`, in the same pull request.** Set `status` to `in_progress` or `done` on the story and to `passed` on each
  check, with a line of `evidence`. A check that needs a real device, a listener or a source nobody could reach stays `pending`, with
  what is missing. A story can be `done` with such a check open if nothing else depends on it. Never invent a result.
- One branch for each story, such as `pol/POL-203`. Look for an open branch or pull request first, so that no two agents do the same.
- A second agent looks over what everything shares: grass, light, water, movement, sound and loading. One object needs only its own review.
- A new idea starts as a story in `POL.json`, numbered on from the highest `POL-9xx`, with `added` saying whose it is.
- **Never delete a story.** One that will not be done gets `status` `wont_do` and a `decision` with the date and why, and moves to the last
  wave. Choices about the plan as a whole go in `plan.decisions`, so that we can remember why.
- **The end of a wave.** The pull request that closes a wave's last open story gives the wave `finished`, with the date. Maintenance follows,
  and gives it `maintenance`. Waves with `record` are only kept to look back on.
- While a pull request called "Maintenance: …" is open and was changed in the last day, leave the files it touches alone.
- Tidying up after each wave is a scheduled task of its own. [MAINTENANCE.md](MAINTENANCE.md) says what it does. Leave it to that task.
- A story whose `assignee` names a thread is being done there. Leave it to that thread.

Words in older stories mean this now:

- **An absorbed code.** `absorbs` lists older stories that became part of one. A brief that names one means the story that absorbed it.
- **Agenda, POS, "DETAILS 1/2", "ISLAND 5".** The planning tool the stories came from. Its texts are not needed. Never wait for it.
- **ARCHITECTURE.md** is part of this file. **`plans/CATALOGUE.md`** is `test/catalogue-inventory.json`, written by `npm run inventory`.

## Ten rules for each story

1. **Keep one entry per ID.** Look in `src/catalogue/lands.ts` for `land-*` and
   `src/catalogue/skies.ts` for `light-*`, `sky-*` and `seasons`. Even if a story calls an existing
   entry new, improve it in place. Keep its looks, actions and links.
   Every entry has one row in `test/catalogue-inventory.json`: its old links, its stories,
   its known faults and whether it is let in. When you add, rename or take out an entry, run
   `npm run inventory`, then write its stories and a line under `changes` in the same pull request.
   `npm test` fails until you do. Never touch `test/catalogue-baseline.json`: it is the list as it once was.
2. **Fit the checks to the subject.** Say what moves, what stays still, and how much error is allowed, before testing.
   Two centimetres might suit a hoof but would hide a whole bee.
3. **Keep evidence before redrawing.** Record a known fault with a failing picture or measurement when its object's
   turn comes. Then mend it and keep the test.
4. **Get approval before admission.** Before changing `src/world/admitted.ts` to `'world'`, link the
   agent's review in the pull request and include a screenshot of the game. Use `?gate`
   (`src/main.ts`) to try the drawing in its place first.
5. **Label every close view.** Say whether the player can take it. On foot, eyes are 0.55 units
   above ground (`src/player/walk.ts`). A low catalogue camera can show a root. To show the player
   can get that view too, record a screenshot from the game.
6. **Take turns on grass.** Build changes to Meadow (`src/style/grass.ts`), its shaders or the wind
   on POL-791. Merge one at a time and start each comparison from the latest merged work.
7. **Name the machine.** Speed and memory figures stay provisional until measured on a named
   machine. A software renderer can show that the game works. Check playing speed on hardware
   in POL-785.
8. **Do not wait.** If a check needs something that comes later, leave it open in `POL.json`, say what is missing, and go on.
9. **Give variety a reason.** Follow POL-132 and the design for each town. Explain why a plant
   grows there or a window opens that way. A count alone cannot tell you where either belongs.
10. **Study before drawing.** Every object you can look at by itself is held against the real thing first, in the same story
    that draws it. Small parts only ever seen together, such as a hinge and its door, are one story.

### Measuring movement

Keep the source and range for real sizes in `test/standards.ts` (a fox stands 0.35–0.50 m at the shoulder).
Label drawing choices, such as how far a flower leans. For each moving part give the origin, axes, positive
direction, units, attachment, driving input, clock and limits. Convert once at the boundary using exactly
3 m per world unit and 9 m² per square unit in tests. Use elapsed simulation seconds and radians.
Keep camera time and time of day separate. Cite the physical law or describe the chosen curve, then
work out one answer independently. For example, a test hinge starting at zero and moving at +0.4 rad/s
for 2 s should turn +0.8 rad about its fixed pin. Check that it passes and a deliberately reversed turn
fails. Measure the visible result at equal times across frame rates. Leave still objects still.

## The game, in rules that do not change

These are the owner's decisions. Keep them fixed when choosing among proposals.

- **An open world.** The player decides where to go and what to look at. Never fence off, order or unlock places, unless the ground itself is in the way. The aim is one island you can walk right across; add nothing that makes that harder.
- **First person.** Ride any train or boat, get down at any station, walk anywhere dry, come close to anything. Exploring is the game. There is no player camera, photo album or journal. The views of trains and boats from outside stay; in a tunnel, the view goes indoors. You never see your own body: grass and flowers move as you pass instead.
- **No timers, scores or failing.** Offer, do not instruct: when something can be done, a small label appears beside it saying what. No tutorials, markers or lists of chores.
- **Never any people**, not even far away. Life is shown by animals, washing, smoke and lit windows. Animals are cute before all else: rounded, with large heads and kind eyes, and their real markings.
- **The look is a hand-drawn 1970s Alpine animation:** clear colour, fine pencil outlines, detail you can lean in to. Not brush strokes, not photographs. Only the island map is 8-bit. Never name or copy a studio, film or character.
- **Grass and cozy homes matter most.** Small things matter, because you see them from close by.
- **Five trains**, each with its own body, interior and moving parts, and a room in every carriage. They travel between towns on different routes. Make one better before suggesting a sixth, and add nothing that only works on a loop, or for one train.
- **Every place has its own** buildings, station, colours, landmark and animal. Nothing is reused with a new coat of paint.
- **Sound is the world outside:** real recordings of water, wind, birds and animals, and a chapel bell that only you ring. No horns, tones or generated effects. The train is quieter than the nature round it:
  soft wheels, steam and an engine at rest, never a whistle.
- **Nothing changes suddenly in view:** trees, light and places blend. The world answers gently: grass leans, animals look up, nothing startles.
- **Everything is seen from arm's length,** from any side, at any hour. There is no back that nobody sees.
- **Better before more.** Between two pieces of work, or two ways to do one, prefer the one that gives a better picture. The game stays playable on `main` at all times.

## Based in reality

The island and its names are made up. What is in it is inspired by real things.

- **Start from real things.** Before drawing something, study photographs of real ones, and write down the details that make it itself.
- **Use real sizes.** One unit is about 3 metres. Record each figure with its source in `test/standards.ts`, and let a test compare ours with it.
- **Be inspired, do not copy.** Mix several real examples into something of our own. No real town, brand, company, person or sign.
- **Keep it believable.** Plants that grow at that height, boats that suit that water, roofs that suit that weather.
- **In our style.** It is a drawing. Leave out what does not help the picture.

Pictures and sounds from outside must be public domain, CC0 or clearly licensed, and are credited: sounds and anything else the game
uses in `public/`, photographs in `references/`, by the rules in [its README](references/README.md). Only the catalogue may show them; the game never
imports from `references/`. Respect a site's robots.txt and rate limits; if it refuses, use another source rather than a way round.
iNaturalist's public API has CC0 photographs of animals and plants. The sound libraries of the United States national parks are in the public
domain. Freesound's robots.txt turns Claude away, so do not use it. Never send anything about the owner to another site.

## How it is built

Three things are kept apart, and flow one way: **map and state in, picture out.**

| | What it is | Changes | Saved |
|---|---|---|---|
| **The map** | A description of the land: hills, lake, lanes, railway, seeds | Never | Comes with the game |
| **The state** | What is happening now: where you are, the hour, what the cow is doing | All the time | Only what cannot be worked out again |
| **The picture** | Shapes, blades of grass, shadows | Every frame | Never |

Drawing never changes the state, and the state never changes the map.

### The map

A map is a value, a `MapPlan` (`src/map/types.ts`), handed to whoever needs it. Today there is one, `src/map/firnmere.ts`.
It is built in layers, each reading only the ones before: **mountains → water → railway → lanes → towns → plants → animals.**

- `Land` works it out once, at the start, as a grid with a spot every 0.625 units. After that anybody can ask `land.at(x, z)`.
- The lake, streams, lanes, station, halts and views are placed by hand. A stop named in `halts` gets level track, a platform, a shelter
  and a map board, and every train calls there. Rules fill the space between, and every join (meadow to forest, rock to snow) has a rule.
- `npm test` measures the result: water runs downhill, the line is no steeper or tighter than a real one, and every home and view can be reached on foot from the station.

### The state

`WorldState` in `src/world/state.ts` holds the time, hour, season and you. It is saved with a version number; a save that no longer
fits is set aside. Things that move keep a state each beside it, which is not saved.

- **Worked out, not stored, where we can.** Trains follow a timetable (`src/world/timetable.ts`), so the time alone says where each one is. The stop
  chosen on the map is `bound` in the state, and `src/world/journey.ts` says what follows from it. Wind and waves are the same.
- **The year is lived, not painted on.** Leaves fall in autumn and trees that shed are bare in winter. Snow buries the grass. A thing with `about`
  is there for only a part of the year: wild flowers have their months, cattle go in to the warm, and what lives in the snow comes out.
- **Every day has its own weather,** worked out from which day it is (`src/world/weather.ts`). After some cold days the lake freezes, from the shore inwards; in a thaw it opens.
- **Far away, nothing moves on.** An animal wakes within 75 units of you, and stops beyond 90. Trains are always awake.

### A thing

Every object, from a lantern to a train, is described in the same way: a `Thing`, in `src/core/thing.ts`.

- `id`, `name`, `group`, `size` (metres, from the real thing) and `looks` say what it is.
- `recipe(look, seed, level)` makes its shape. `acts`, `start`, `step`, `where` and `pose` say what it does. Simple things have only a recipe and a place.
- `use` says what you can do with it from close by: the words on the button, how near, and what changes. `src/player/reach.ts` finds
  what E, the button and a tap mean; a fixed spot that is not a thing can be added there too.
- `voice` names its recording in `public/sound/`, single calls with silence between, and whom it answers. `src/sound/calls.ts` lets one
  near you call now and then, from where it stands, and when you pet it. With `rung` it is a bell: heard only when used, stroke by stroke.
- The train is heard through `src/player/riding.ts`: a knock for each wheel at a joint of the rails, a puff for each quarter turn (`src/sound/wheels.ts`).
- `solid` says how near its middle you can come, and `walls` where its fences run, for whoever walks (`src/player/walk.ts`).
- `lights` says which rooms of a home have a lamp lit at an hour. Mark the windows of a room with `room` in `window()`; the crowd turns each lamp
  up or down little by little, so a thing only says on or off.
- `hearth` says where smoke comes out of its chimney, and how strongly the fire burns at an hour. `src/draw/smoke.ts` draws all smoke at once.
- `about` says how much of it there is at a time of year, 0 to 1. Without it, a thing is always there.
- `joins` says where it belongs in the world. It reads the land only through the `site` it is given.
- `recipe`, `step`, `where` and `pose` are **pure**: same in, same out. All that a thing can notice comes in as `senses`.
- Abilities are shared functions in `src/abilities/` (`roam`, `steps`, `legs`, `hop`, `swim`), not parent classes.

### The lifecycle and the gate

| When | Moments a thing can ask for in `joins` |
|---|---|
| Building, in this order | `terrain`, `water`, `railway`, `town`, `plants`, `animals`, then `ready` |
| Living in it | `step`, `hour`, `wake` and `sleep` |
| Changing it while you watch | `admitted`, `removed` |

**The gate** is the list in `src/world/admitted.ts`: `'drawing'` is in the catalogue only, `'world'` is in the open world too.
Add `?gate` to the address of the game to let things in and out while you watch.

### One frame

In this order, from `src/main.ts`: wishes from mouse, keys and touch; you move; the world takes one step; the camera is placed;
drawing (sky, crowd, one new shape at most, grass, reflections, pencil lines); sound. `src/draw/pace.ts` draws less if frames are slow.

### What it does not do yet

Know these limits, and do not build further on them:

- The whole valley is built at the start. Only ground and grass are in tiles. The aim is squares, brought in near you and let go behind you, with the same result whichever square asks.
- The shape store keeps all it has made. It needs a total.
- `src/player/explorer.ts` knows today's one train by name. A new train should be one new file.

### Loading

- The scripts are small; the wait is the work done on arrival. `npm run check -- load` says how much of each, and fails if the scripts grow past their limit.
- The first view waits only for what it shows. Anything large, such as a recording or a shape made elsewhere, is fetched when it is about
  to be needed, one at a time, by an address that is relative. Files in `assets/` are named after their contents.
- `public/sw.js` keeps the game on the device. It asks for the page afresh each time, so a new version shows at the next visit.

### Choices already made

- **Three.js, with our own small engine on top.** No Unity, Godot, Babylon.js or physics engine. WebGPU perhaps later.
- **Functional core, imperative shell.** Deciding is pure; only the outside layer changes things. Compose abilities; no deep inheritance.
- **No singletons.** A part is handed what it needs. In the first game they were why only one place could exist at a time.
- **No Entity Component System.** We have dozens of thinking things, not thousands. Grass, leaves and waves live on the graphics chip and have no state each.
- Busy code may change its own state in place, to avoid making objects every frame, if it still gives the same answer. A class is fine for one-off machinery, such as the store or the camera.

## Detail: the closer you look, the more there is

A recipe makes a shape in four levels. The sizer (`src/detail/sizer.ts`) turns how many dots tall a thing looks into a level, the store has
finer shapes made in the background, and the crowd (`src/draw/crowd.ts`) draws all that share a shape together and grows the new parts in.

| Level | Fully there at | What it holds | A house |
|---|---|---|---|
| 1. Far | up to 25 dots tall | Outline and main colours | Walls, roof, chimney |
| 2. Middle | 60 | Parts you can name | Windows, door, shutters |
| 3. Near | 320 | What each part is made of | Tiles, boards, stones, hinges |
| 4. Close | 1,200 | Wear and touch | Grain, nails, moss, chips |

- **Finer adds, never replaces.** Place, size and colour stay the same from level to level. A level is kept only if it makes a better picture.
- **Real rules, small real faults.** Bricks, tiles, leaves and fur follow how real ones are laid or grow. Randomness only varies what varies in life.
- **How large it looks on the screen decides**, zoom included. Never the direction you look in, or how the ground is divided up.
- **The engine blends, not the object.** Parts grow in, fine marks fade. Melting is for leaves only. Blends follow movement, not a clock: stand still and nothing changes.
- **Never a stutter.** Shapes are made ahead of time and in small helpings.
- **Each part has its own dice.** `dice(seed)` gives the same numbers in order, so one more call moves everything after it. Use `s.dice('chimney')`. Inside `s.level(…)` the dice are put back afterwards.

## Folders

```
src/lib/        numbers, dice, matrices. Knows nothing of the game
src/core/       what a shape and a thing are; the lifecycle; the registry and the gate
src/map/        the plan of the land: terrain, streams, railway, colours. Numbers only
src/abilities/  roam, steps, legs, hop, swim, year: shared by things
src/things/     one description for each object; index.ts lists them all
src/world/      the world being built and lived in; the state; the timetable; the weather; who is let in
src/detail/     sizer, store, and the makers that work in the background
src/style/      the art style by itself: light, sky, pencil, surfaces, grass, water. Needs only Three.js and lib
src/draw/       draws our world in that style: crowd, land, water, and how much this machine can draw
src/player/     hands, the sticks for fingers, walking, what your eyes see
src/sound/      what you hear
src/atlas/      the 8-bit map you open: the land, homes, trains and animals from above, dot by dot. Fetched when first opened
src/page/       the sheets that open over the world, and keeping the game on the device for the next visit
src/catalogue/  every thing, one at a time, and the oddities
src/main.ts     puts them together
blender/        scripts that make soft shapes in Blender, for src/things/shapes/. The game, the tests and the build do not need it
legacy/         sketches: simpler drawings in JavaScript, for the catalogue only, until each is drawn in detail
maps/           the seven places of the first game, kept as numbers. Nothing reads them yet
references/     photographs to draw from, and the list of films. Shown in the catalogue, never in the game
archive/        pictures of older versions, to compare with. Never changed, never in the game
test/           checks that need no browser; standards.ts holds real sizes, with their sources
check/          checks in a real browser, and the kept pictures of the art style
style.html      the art style on one small scene; catalogue.html is the catalogue, index.html the game
```

`test/project.ts` holds the list of which folder may use which, and fails if one breaks it. The first game is in the git history at commit
`9f0f056`, under `valley/`.

## Writing code

### Adding an object

1. **Study** photographs, and record its size in `test/standards.ts`.
2. **Draw** it in `src/things/`, in four levels, and add it to `src/things/index.ts`. It starts as `'drawing'` in `src/world/admitted.ts`.
3. **Look** at it in the catalogue: every level, look and act, by day and night, in all four seasons. If it takes the place of a sketch, name the two in `DONE` in `src/catalogue/sketches.ts`.
4. **Let it in** after the catalogue review, passing tests and [approval](#ten-rules-for-each-story).
   Change its word to `'world'`, then look at it in its place.
5. **Delete** the sketch from `legacy/` once an agent links evidence that the replacement is better and old links work.

### A shape from Blender

For soft, round shapes that are hard to write by hand: cushions, bodies, bread. Blender is a workshop and makes shapes only. A `.glb` with
materials of its own would lose our pencil lines, snow and wind.

- Write `blender/ID.py` with the helpers in `blender/workshop.py`, then `npm run shapes -- ID`. It writes a file into `src/things/shapes/`,
  at most 60 KB. `-- ID --same` says whether the script still gives that file, byte for byte. The first run fetches Blender, about 430 MB.
- Name the file in the thing's `carving`, as an `import()`, never at the top of the file. Then nobody downloads it before one is about to be drawn.
- The recipe is handed it, draws it with `carve` (`src/core/carved.ts`), gives each named paint its colour and surface, and adds small detail
  itself, on the `spots` the script has marked. `boulder` in `src/things/ground.ts` is the example.

### The catalogue

`catalogue.html` shows whatever can be seen, alone. It is for us: players are not shown a way to it, and the link is in the README.

- The address names what you see, such as `#cow/0/night/winter/graze`. The key D holds the detail at a level.
- What walks can be tried on a slope, on uneven ground and by a shore, with the key G or in the address: `#fox/0/slope/walk`.
  `npm run watch` measures it there. Do both before it goes into the world. The ground is in `src/catalogue/ground.ts`.
- Before you make something move, find a film of it, add it to `references/films.json` and lay it beside ours with `npm run film`.
- Photographs of the real thing stand beside ours, to find what is missing: name them in `src/catalogue/likeness.ts`. The key C puts them away, and the search finds every thing that has some under `photo`.
- Things appear by themselves. Land, sky and effects get an entry in `lands.ts`, `skies.ts` or `workings.ts` in `src/catalogue/`. A new effect, blend or trick needs one too.
- **See something odd? Write it in `src/catalogue/oddities.ts` first:** what is seen, why, what stops it, where. Give it an entry in `workings.ts` that shows it, then mend it.

### One job each

- A file has one reason to change. If you need "and" to say what it does, split it.
- **The art style lives in `src/style/`** and nowhere else, and knows nothing of the game, so that other projects can use it. Its [README](src/style/README.md) says how it is changed on purpose.
- Only `src/style/`, `src/draw/`, `src/catalogue/`, `src/main.ts` and the camera know Three.js. Everything else is numbers and runs in Node.
- Look in `src/lib/` first. When a second place needs the same thing, move it there; do not copy it.
- Never write `if (id === 'cow')` in the engine. Add a field to `Thing`, with a default that leaves the others alone.
- `legacy/` is only to be looked at. Never import it outside `src/catalogue/sketches.ts`, copy its style, or tidy it.

### Keep it easy to change

- **Leave each file a little better.** When a file is hard to read or passes about 250 lines, split it by reason to change, in a pull
  request of its own that changes nothing else.
- **Patterns we use:** a pure function that decides, and a thin shell that acts. Data that describes a thing (`Thing`, `Entry`, `MapPlan`),
  and one engine that reads it. Small abilities put together. If a new thing needs a change in the engine, the description lacks a field.
- **The third time, build a tool.** If a step is slow or done by hand again and again, make it quick or make it a command.
- Take out what nothing uses.

### Style

- TypeScript, checked strictly. Python only in `blender/`.
- One statement to a line, and lines under about 110 characters. The check fails at 160.
- Use words for names, except for x, y, z and simple loop counters.
- Do not reformat a file in the same pull request as a change to what it does.
- Comments and text in the game use plain words: no jargon, no boasting.

## Checking your work

| Command | What it does | Time |
|---|---|---|
| `npm test` | Lint, types, the map, every shape, the world walked on foot, and the rules of the project | 20 seconds |
| `npm run build` | Builds the site into `dist/` | seconds |
| `npm run check` | Plays the built game in a browser, opens the whole catalogue, listens to every sound, and compares the art style with its kept pictures. Measures what a first visit loads, and starts the game again with no connection. Reads off the lake how it mirrors, near and far, and whether it lies calm as you ride past, and whether the foam on the streams is soft and steady. Holds the train's sound against the valley's (`SAVE=folder` keeps it, to listen to). Add `-- demo`, `-- water`, `-- load`, `-- sound`, `-- train`, `-- catalogue` or `-- style` for one part | about 90 seconds |
| `npm run dev` | Serves the game while you work | |
| `npm run watch -- fox` | After a build: follows one thing in the catalogue over flat, sloping and uneven ground and a shore, saves strips of pictures in `visual-review/watch-fox/`, and measures feet that slide, float or sink, and sudden moves. `-- fox sit 12` asks for another act and time. `--world` does it in the open world, `--prove` shows that each fault is found | 10 seconds |
| `npm run film -- cow` | After a build: lays frames of a real film above ours, at the same part of a stride or of a second, in `visual-review/films/`, and says in what order the feet land in each. `-- stream` is the other one. The films and what they taught us are in `references/films.json`. Needs `ffmpeg` | 15 seconds, and a minute the first time |
| `npm run shadows -- cow` | After a build: holds our shadow against the true one, which Blender finds, and says how far they agree. White in the picture is right, blue is missing, red is ours alone. No name: every entry, worst first. `-- --prove` shows that it sees a fault | 10 seconds, 4 minutes for all, and minutes the first time |
| `npm run shapes -- boulder` | Makes a shape again from its script in Blender | 5 seconds, and minutes the first time |
| `npm run sounds -- day` | Cuts a recording again from the original, by its recipe in `check/cut-sounds.cjs`. Needs ffmpeg | seconds |
| `npm run inventory` | Writes the list of the catalogue again, and says what is still to be filled in | seconds |
| `npm run archive -- COMMIT FOLDER` | Takes fixed pictures of the meadow in another version, with what each one costs. Tried on `e94f9a4` and `2eefc4f`; others may need a change to `check/archive/shoot.cjs`. Needs Podman. The places are in `check/archive/route.json` | over an hour |

The checks find Playwright's own browser, or the one a cloud machine keeps. To use another: `CHROMIUM=/path/to/chrome-headless-shell npm run check`.

- Test against the **real world**, not only against the code: gradients, curves, heights and widths come from cited sources.
- A bug gets a check that fails first, then the fix. If a computer could have found it, teach `test/map.ts` or `test/shapes.ts` to.
- Never weaken or skip a check to get it to pass.
- When a part is moved and should look the same, compare pictures before and after, dot for dot.
- **Look at pictures.** Checks do not see ugliness. Judge by day and by night, at desktop size first, then tablet and phone, from the train and from half a metre away on foot.
- Say plainly what was not checked. The browser used has no graphics chip, so sound by ear, real speed, Safari and the feel of the controls need a real computer.

### Agent visual review

Commit the changes first. Look at five pictures or so: three of the game, and the catalogue entries that matter. The style check
compares the kept pictures by itself, so those are listed only if the pull request changes them. Full verification keeps the rendered images in a fresh local folder
under `visual-review/`. Include changed catalogue entries with `REVIEW_IDS=cow,grass` and, for a story
in the working copy, add `REVIEW_STORY=POL-204` to put the relevant checks in the prompt. An absorbed
code finds the story that absorbed it.

1. Open the printed `prompt.md` and use a vision-capable agent to inspect each image and reference.
   The agent reading this can do that unless the story requires an independent or blind review.
   For a blind comparison keep the key and labelled files away from the judge until the verdict.
2. Fill in the adjacent `report.json`. Record a specific observation and verdict per image. Use
   `pending` for anything you cannot inspect. Reproduce defects, test repairs and rerun verification.
   Keep the additional story views, motion tests and device checks. A still cannot prove them.
3. Run `npm run review` before opening or merging the PR. Include the result and findings in it.
   This checks the latest report against the revision and images. The agent judges the pictures.
   Never use a green automated run alone as visual approval.

## Screens, input and speed

- Design at 1440 x 900 and 1920 x 1080, then see that it still works at tablet and phone size.
- Controls belong to things in the world, with a label beside the thing (`src/page/tag.ts`) and a key. Only the map may have a button of its
  own on the screen: a platform clock changes the hour, a weather house the season, a nest box hushes the valley, and a board on the platform opens the map. What a thing asks of the whole world is its `wish`. Never depend on hovering, or on a touch gesture, alone. On a Mac you
  click and drag to look; on a touch screen there is one stick to walk and one to look, and dragging looks too. A press that
  neither moves nor lasts is a tap, and never also a look.
- Buttons are at least 44 px for touch, and stay clear of rounded corners.
- `src/draw/pace.ts` starts from what the machine says it is, and lowers quality step by step if frames are late.
  On a phone, and on any machine while you ride, the wide shadows and the reflection are drawn by turns (`src/draw/turns.ts`), and edges are smoothed afterwards (`src/style/shaders/finish.ts`):
  Safari on an iPhone slows down badly when it smooths many triangles as it draws. Send lists to the graphics chip before a picture is begun, never in the middle.
  `npm run check -- demo` counts what a phone has to draw and fails if it grows past its limit. For real speed, add `?pace` to the address on the
  device: it shows how many frames a second, and how many of them are late. `?trial` leaves out one part after the other and says what each costs.
- No random grain fixed to the screen, and no pattern finer than a dot of it: both crawl as you move. In ground colours, fade fine marks with `fine()`.

## Pull requests

Attach the revision, exact replay command, inputs, expected and actual results for each check.
When two changes touch the same kept picture, record their common starting commit and merge one
at a time. Compare the second against updated `main`. Show its effect alone and both changes together.
Get a reviewing agent's approval for any intentional change to a kept picture in that pull request before
merging. Never refresh pictures just to pass or defer approval to a later review.

- Run `npm run verify` locally before opening each pull request and again after any changes.
  On Apple silicon, use `npm run verify:podman` for the same checks in Linux browsers.
  Include the results in the pull request. If only `POL.json` or a guide changed, it runs the tests alone, and no review is needed.
- Do not add or trigger CI workflows for pull request checks. Run them locally so work can
  continue without waiting for a CI runner. Keep the existing deployment workflow for `main`.
- **Keep it small.** One thing that can be looked over in ten minutes: aim for under 300 changed lines, without data and pictures. A large
  story is several pull requests, each of which leaves the game better and playable. Move or tidy code in one, change what it does in another.
- **Merge it the same day.** Open it when it passes, read the whole diff once as a stranger would, mend, merge, and check that the site was
  published. An open pull request goes before new work.
- **When `main` moves while you check:** merge it in. If the two changes share no file but `POL.json` and the guides, and both passed
  `npm run verify`, then `npm test` and `npm run build` on the merged work are enough. If they share one, verify again.
- **Say so before you move a shared file**, to any thread that uses it.
- One story at a time, from a branch. A new idea starts as a story in `POL.json`, with criteria that can be checked, before any code.
- Merge only when `npm test`, `npm run build`, `npm run check` and `npm run review` all pass. Merging to `main` publishes the site, so leave nothing finished on another branch.
- Change `README.md` if the player can do something new. Keep it short, and keep its "work in progress" banner until the owner says to take it down.
- Write for a reader who is not a programmer: short, plain, what changed for the player first.
