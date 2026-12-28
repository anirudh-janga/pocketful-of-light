# Working on Pocketful of Light

An open world game: you are a photographer exploring a hand-drawn island, taking
pictures from all kinds of places. Walk, ride the trains, row out on the water, go where you like. It is
cozy, and a work in progress that will go on being improved. It is a web game for desktop browsers first, and it works on tablets and phones too. This file is for whoever works on it next.

**Read first:** [plans/README.md](plans/README.md) says what is finished, what
comes next and what the owner has decided. The direction now is
[plans/PHOTOGRAPHER.md](plans/PHOTOGRAPHER.md). [ARCHITECTURE.md](ARCHITECTURE.md) says how the game is
built, how we want it built, and which design patterns we use. Keep it true: change it in the same pull request as the code.

## The direction

1. **An open world.** The player decides where to go and what to photograph. Trains and boats are ways to get about and things to photograph, not the goal. Never fence off, order or unlock places, unless the ground itself is in the way.
2. **A photographer.** Everything is there to be looked at and photographed, from any side, at any hour. Judge work by the picture it gives.
3. **Fictional, but based in reality.** The island, its cities, towns and villages are made up. What is in them is inspired by real things: how they are built, how large they are, how they move, where they grow. See "Based in reality" below.
4. **Never finished.** Prefer making what is there better over adding more. Leave each thing you touch better than you found it, and keep the game playable on `main` at all times.

The game was written again in TypeScript, and today it is one valley, [the demo](plans/DEMO.md). The aim is one island
you can walk right across ([ARCHITECTURE.md](ARCHITECTURE.md)). Do not add anything that makes that harder.
The first game is in the git history at commit `9f0f056`, under `valley/`.

## The game, in rules that do not change

- First person, with a camera: ride any train or boat, get down at any station, walk anywhere dry, take pictures. The views that follow a train or a boat from outside stay too. No timers, scores or failing. You never see your own body.
- **Never any people**, not even far away. Life is shown by animals, washing, smoke and lit windows.
- The look is a hand-drawn 1970s Alpine animation: clear colour, fine pencil outlines, detail you can lean in to. Not brush strokes, not photographs. The island map is the one thing drawn in 8-bit style. Never name or copy a studio, film or character.
- Grass and cozy homes matter most.
- **Five trains**, each with its own body, interior and moving parts. Make an existing one better before suggesting a sixth.
- Every place has its own buildings, station, colours, landmark and animal. Nothing is reused with a new coat of paint.
- Sound is the world outside: real recordings of water, wind and birds. No horns, tones or generated effects. The train is quieter than the nature round it.
- Nothing changes suddenly in view: trees, light and places blend.

## What we are building towards

A world that rewards coming close. When choosing between two pieces of work, or
two ways to do one, prefer the one that gives a better picture.

- **Everything is seen from arm's length.** The player can walk to any wall, tree, boat or animal. There is no back that nobody sees. Look at new things from half a metre as well as from the train.
- **The world answers gently.** Grass leans, flowers sway, animals look up. Nothing snaps, startles or punishes.
- **Every place works in all four ways:** ridden, walked, rowed (if it has water) and looked at from outside.
- **Trains go somewhere.** Today there is one train on one loop. It is to become one network with a route for each train ([plans/RAILWAY.md](plans/RAILWAY.md)). Do not add anything that only works on a loop, or for one train.
- **Offer, do not instruct.** When something can be done, a button appears saying what. No tutorials, markers or lists of chores.

## Based in reality

- **Start from real things.** Before drawing an object, animal, building or place, study photographs of real ones, and write down the details that make it itself.
- **Use real sizes.** One unit is about 3 metres. Look the figure up, record it with its source in `test/standards.ts`, and let a test compare ours with it.
- **Be inspired, do not copy.** Mix what you learn from several real examples into something of our own. No real town, brand, company, person or sign, and no exact copy of a protected design.
- **Keep it believable.** Things belong together: plants that grow at that height, boats that suit that water, roofs that suit that weather. A place may be odd, as long as it could exist.
- **Give the real thing's details, in our style.** It is a drawing, not a photograph. Leave out what does not help the picture.
- **Names are made up** too, and should sound like the place.

## The closer you look, the more there is

Details are made by procedural generation, and grow as the frame gets closer. The
design is in [plans/ENGINE.md](plans/ENGINE.md), and how it works in [ARCHITECTURE.md](ARCHITECTURE.md).

- **A recipe, not a model.** A seed, some choices and a level of detail make the shape. The same three always make the same thing.
- **Real rules, small real faults.** Bricks, tiles, leaves and fur follow how real ones are laid or grow. Randomness only varies what varies in life.
- **Finer adds, never replaces.** Place, size and colour stay the same from level to level. Each part has its own dice, so adding one never moves another.
- **How large it looks on the screen decides**, zoom included. Never the direction you look in.
- **The engine blends, not the object.** Fade, grow in or slide. Melting is for leaves only. Blends follow movement, not a clock: stand still and nothing changes.
- **Never a stutter.** Make shapes ahead of time and in small helpings. No object is built in one go while the player waits.

## Where things are

The folders, and what each is for, are listed in [ARCHITECTURE.md](ARCHITECTURE.md#folders). The files you will want first:

```
src/things/index.ts           every object. Put a new one here and it is in the catalogue
src/world/admitted.ts         who is let in to the open world
src/core/thing.ts             what an object may say about itself
src/core/shape.ts             the tools a recipe draws with
src/map/firnmere.ts           the plan of the valley
src/catalogue/oddities.ts     what has looked wrong, why, and what stops it
test/standards.ts             real sizes, with their sources
src/style/README.md           the art style, and how to use it elsewhere
```

### Every object stands alone

- **Draw it, look at it, then let it in.** Describe it in `src/things/`, add it to `index.ts`, and list it in `plans/CATALOGUE.md`. It starts as `'drawing'` in `admitted.ts`. When it is right in the catalogue at every level of detail, by day and night and in all four seasons, and `npm test` passes, change that to `'world'`.
- It says where it belongs in `joins`, and reads the land only through the `site` it is given. Nothing else needs to know it exists.
- Whatever can be seen can be looked at alone. That goes for the engine too: a new effect, blend or trick gets an entry in the catalogue.
- **See something odd? Write it in `oddities.ts` first:** what is seen, why, what stops it, where. Give it an entry in `workings.ts` that shows it, then mend it.
- The catalogue is for us. Players are not shown a way to it; the link is in the README.
- `legacy/` is only to be looked at. Never import it outside `src/catalogue/sketches.ts`. The catalogue calls its drawings sketches. When one has been drawn again, name the two in `DONE` there, so that it is listed once; delete the sketch when the owner likes the new one better.

### One job each

- A file has one reason to change. If you need "and" to say what it does, split it.
- **The art style lives in `src/style/`** and nowhere else. It knows nothing of the game, so that other projects can use it. Its [README](src/style/README.md) says what makes the style, and how it is changed on purpose.
- Only `src/style/`, `src/draw/`, `src/catalogue/` and the camera know Three.js. Everything else is numbers and runs in Node.
- Look in `lib/` first. When a second place needs the same thing, move it to `lib/`; do not copy it.
- Never write `if (id === 'cow')` in the engine. Add a field to `Thing`, with a default that leaves the others alone.
- `dice(seed)` gives the same numbers every time, in order. One more call moves everything after it, so give each part its own: `s.dice('chimney')`. Inside `s.level(…)` the dice are put back afterwards, so finer detail cannot move anything rougher.
- `recipe`, `step`, `pose` and `where` are pure: same in, same out.

## Changing the land

`src/map/firnmere.ts` describes the valley: hills, lake, streams, railway, lanes and views. The layers are always made in
the same order, each reading the ones before. `npm test` measures the result: water runs downhill, the line is no steeper
or tighter than a real one, and every home and view can be reached on foot from the station.

## Checking your work

| Command | What it does | Time |
|---|---|---|
| `npm test` | Lint, types, the map, every shape, the world walked on foot, and the rules of the project | half a minute |
| `npm run build` | Builds the site into `dist/` | seconds |
| `npm run check` | Plays the built game in a browser, opens the whole catalogue, and compares the art style with its kept pictures. Add `-- demo`, `-- catalogue` or `-- style` for one part | 2 to 4 minutes |
| `npm run dev` | Serves the game while you work | |

- Test against the **real world**, not only against the code: gradients, curves, heights and widths come from cited sources. One unit is about 3 metres. Record a source beside any figure you add.
- A bug gets a check that fails first, then the fix.
- If somebody spots an oddity a computer could have found, teach it to `test/map.ts` or `test/shapes.ts`.
- Never weaken or skip a check to get it to pass.
- **Look at pictures.** Checks do not see ugliness. Judge by day and by night, at desktop size first, then tablet and phone, from the train and from close by on foot.
- Say plainly what was not checked. Sound by ear, real speed and the feel of the controls cannot be checked here: the browser used has no graphics chip.

## Screens, input and speed

Desktop browsers come first, with a mouse and keyboard. Tablets and phones come
second and must keep working. See [plans/DESKTOP.md](plans/DESKTOP.md).

- Design at 1440 x 900 and 1920 x 1080, then see that it still works at tablet and phone size.
- Every action has a key and a button. Never depend on hovering, or on a touch gesture, alone.
- Things are drawn by the crowd, all that share a shape together. The ground and the grass are in tiles, so what is out of view costs nothing.
- `src/draw/pace.ts` starts from what the machine says it is, and lowers quality step by step if frames are slow. Pictures always get full quality.
- Detail may depend on how large a thing looks on the screen, never on which way you look or how the ground is divided up. When a thing is drawn more simply far off, it must keep its place, shape and colour, and change a little at a time.
- No random grain fixed to the screen, and no pattern finer than a dot of it: both crawl as you move. In ground colours, fade fine marks with `fine()`.
- Buttons are at least 44 px for touch, and stay clear of rounded corners.

## Code style

TypeScript, checked strictly. `legacy/` is the exception: it is packed tight and in JavaScript. Do not copy its style, and do not tidy it.

- One statement to a line, and lines under about 110 characters. The check fails at 160.
- Use words for names, except for x, y, z and simple loop counters.
- Do not reformat a file in the same pull request as a change to what it does.
- Edit files directly or with Node. No Python in the project.

## Pictures and sounds from outside

Use only public domain, CC0 or clearly licensed material, and credit it in
`public/`. Photographs are for reference: study the shapes, then draw
them. Keep the ones you used in `references/`, by the rules at the top of its
README: only if the licence allows sharing, otherwise a link. The game never
imports from there. Respect a site's robots.txt and rate limits; if it refuses, use another
source rather than a way round. iNaturalist's public API has CC0 photographs of
animals and plants. Never send anything about
the owner to another site.

## Pull requests

- One story, one pull request, from a branch. The story and its acceptance criteria are in `plans/`. In the same pull request, tick it there, update the table in `plans/README.md`, and change `README.md` if the player can do something new.
- A new idea starts as a story in a plan, with criteria that can be checked, before any code. Plans are words only; no code is kept in `plans/`.
- Everything ends up on `main`, the default branch. Leave nothing finished sitting on another branch.
- Merge only when `npm test`, `npm run build` and `npm run check` all pass. Merging to `main` publishes the site.
- Keep the "work in progress" banner at the top of `README.md` until the owner says to take it down.
- Write for a reader who is not a programmer: short, plain, what changed for the player first.

Comments and text in the game follow the same voice: plain words, no jargon, no boasting.
