# Working on Inkwell Railways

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

Today the game shows one place at a time, and you travel between them. The aim is one island
you can walk right across ([ARCHITECTURE.md](ARCHITECTURE.md)). Do not add anything that makes that harder.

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
- **Trains go somewhere.** Each place has a ring of track today. That is to become one network with a route for each train ([plans/RAILWAY.md](plans/RAILWAY.md)). Do not add anything new that depends on the ring.
- **Offer, do not instruct.** When something can be done, a button appears saying what. No tutorials, markers or lists of chores.

## Based in reality

- **Start from real things.** Before drawing an object, animal, building or place, study photographs of real ones, and write down the details that make it itself.
- **Use real sizes.** One unit is about 3 metres. Look the figure up, record it with its source in `valley/test/standards.mjs`, and let a test compare ours with it.
- **Be inspired, do not copy.** Mix what you learn from several real examples into something of our own. No real town, brand, company, person or sign, and no exact copy of a protected design.
- **Keep it believable.** Things belong together: plants that grow at that height, boats that suit that water, roofs that suit that weather. A place may be odd, as long as it could exist.
- **Give the real thing's details, in our style.** It is a drawing, not a photograph. Leave out what does not help the picture.
- **Names are made up** too, and should sound like the place.

## The closer you look, the more there is

Details are made by procedural generation, and grow as the frame gets closer. The whole
design is in [plans/ENGINE.md](plans/ENGINE.md). It is not built yet; new work should already fit it.

- **A recipe, not a model.** A seed, some choices and a level of detail make the shape. The same three always make the same thing.
- **Real rules, small real faults.** Bricks, tiles, leaves and fur follow how real ones are laid or grow. Randomness only varies what varies in life.
- **Finer adds, never replaces.** Place, size and colour stay the same from level to level. Each part has its own dice, so adding one never moves another.
- **How large it looks on the screen decides**, zoom included. Never the direction you look in.
- **The engine blends, not the object.** Fade, grow in or slide. Melting is for leaves only. Blends follow movement, not a clock: stand still and nothing changes.
- **Never a stutter.** Make shapes ahead of time and in small helpings. No object is built in one go while the player waits.

## Where things are

```
valley/index.html, src/shell.js   the page that stays: sound, journeys between places
valley/ride.html,  src/main.js    the game, showing one place (?at=<id>)
valley/catalogue.html, src/catalogue/  everything the game draws, one thing at a time
valley/src/lib/                   libraries: landforms, house, weather, and the pieces of railway, yard and shore. No knowledge of any place
valley/src/isles/<id>/            one place: land.js, layout.js, homes.js, index.js. Data and drawings only
valley/src/isles/here.js          which place this page shows
valley/src/land.js, track.js, village.js, woods.js, haunts.js   turn a place into numbers
valley/src/ground.js, water.js, trees.js, homes.js, fauna.js…   draw those numbers
valley/src/trains/, rooms/        the five trains and their interiors
valley/src/walk.js, gangway.js    where you can walk, as numbers (piers.js draws the plank walks)
valley/src/feet.js                the thumb stick, and the buttons that offer what you can do
valley/src/floorplan.js, inside.js  walking about in a train's room
valley/src/hull.js                the space each carriage takes up, so the camera never ends up in an empty one
valley/src/moorings.js, voyage.js where you can row, and time on the water (rowing.js draws the boats)
valley/src/world.js               puts it together; camera.js, photo.js, journal.js, map.js are the player's side
valley/test/                      checks that need no browser
valley/src/roster.js, lives.js    the trains and their carriages; what each animal can do
valley/src/craft.js, blooms.js, bulbs.js  boats, flowers and strings of lights, one at a time
valley/check.cjs                  checks in a real browser
plans/                            every plan, its stories, and what is ticked
references/                       photographs of real things to draw from, with licences
```

Dependencies point one way: **lib → places → layout → drawing → world → main**.
`npm test` fails if a library or a place imports the engine. A place that needs
something from the engine is handed it as an argument.

### Every object stands alone

- Each thing has a drawing function of its own that is told where to stand. The game and the [catalogue](plans/CATALOGUE.md) both call it. Never draw something new inside a larger loop where it cannot be taken out.
- What an animal can do has a name in `lives.js`, so the catalogue can show each behaviour by itself.
- A place names its `landmarks`, and puts what only it has in `pieces`.
- Judge new or changed things in the catalogue first, then in the game. After adding one, run `node valley/test/catalogue.mjs --write`.

### One job each

- A file has one reason to change. If you need "and" to say what it does, split it.
- Layout modules hold only numbers and run in Node. Drawing modules make meshes and decide nothing about where things stand.
- Look in `lib/` first. When a second place needs the same thing, move it to `lib/`; do not copy it.
- Never write `if (HERE === 'somewhere')` in the engine. Add a field to the place's description, with a default that leaves the others alone.
- `dice(seed)` gives the same numbers every time, in order. One more call moves everything after it, so give new features their own dice.

## Adding or changing a place

1. Write down in `plans/ISLAND.md` what makes it unlike the others.
2. Look up the real thing, and note sizes and sources in `valley/test/standards.mjs`.
3. Make `valley/src/isles/<id>/`, list it in `isles/here.js`, and set `open: true` in `places.js`. Copy the shape of the newest place.
4. `npm test <id>` until it passes, then look at it: day, sunset and night, from the train and from above.

It must have a tunnel (journeys arrive by it), at least five buildings of its
own besides the station, a `landmark` seen from the line, an animal, and two
`moments` for the journal. On foot, every door and viewpoint must be reachable
from the platform; if the station stands over water or air, give it `walks`.
Rowing boats find their own moorings on any open water.

If you change the engine, `node valley/test/fingerprint.mjs` prints a code for
every part of Edelbrook. Compare before and after; it should only change on purpose.

## Checking your work

| Command | What it does | Time |
|---|---|---|
| `npm test` | Lint, island rules, every place measured | seconds |
| `npm run build` | Builds the site into `dist/` | seconds |
| `npm run check` | Plays the built game in a browser, about 60 checks. Add `-- stories`, `-- front`, `-- places` or `-- catalogue` for one part, and `TO=<id>` for one place | 1 to 2 minutes |
| `npm run dev` | Serves the game while you work | |

- Test against the **real world**, not only against the code: gradients, curves, heights and widths come from cited sources. One unit is about 3 metres. Record a source beside any figure you add.
- A bug gets a check that fails first, then the fix.
- `valley/test/reach.mjs` walks out from every station by the same rules as the player. Every door and viewpoint must be reachable.
- `valley/test/place.mjs` also walks to every rowing boat and rows it about for minutes, which must never touch land.
- `valley/test/shores.mjs` looks for water in the wrong place: land in a lake, streams shut off or buried, lakes that spill, boats over land. If somebody spots another oddity, teach it there.
- Never weaken or skip a check to get it to pass.
- **Look at pictures.** Checks do not see ugliness. Judge by day and by night, at desktop size first, then tablet and phone, from the train and from close by on foot.
- Say plainly what was not checked. Sound by ear, real speed and the feel of the controls cannot be checked here: the browser used has no graphics chip.

## Screens, input and speed

Desktop browsers come first, with a mouse and keyboard. Tablets and phones come
second and must keep working. See [plans/DESKTOP.md](plans/DESKTOP.md).

- Design at 1440 x 900 and 1920 x 1080, then see that it still works at tablet and phone size.
- Every action has a key and a button. Never depend on hovering, or on a touch gesture, alone.
- One place is drawn at a time, in a frame that is thrown away on leaving, so its memory comes back.
- Merge small shapes (`Solid`), use instances for grass, flowers and trees, and split by tiles so what is out of view costs nothing.
- `main.js` lowers quality step by step if frames are slow. Pictures always get full quality.
- Detail may depend on how large a thing looks on the screen, never on which way you look or how the ground is divided up. When a thing is drawn more simply far off, it must keep its place, shape and colour, and change a little at a time.
- No random grain fixed to the screen, and no pattern finer than a dot of it: both crawl as you move. In ground colours, fade fine marks with `fine()`.
- Buttons are at least 44 px for touch, and stay clear of rounded corners.

## Code style

The code is moving to readable lines and TypeScript, step by step. See
[plans/CODE.md](plans/CODE.md). Until each step is done:

- One statement to a line, and lines under about 110 characters, in everything new. Much of the older code packs several functions into one line. Do not copy that.
- Use words for names, except for x, y, z and simple loop counters.
- Do not reformat a file in the same pull request as a change to what it does.
- Once TypeScript is set up (Code 2), write new files in it, and move a file before giving it real work.

## Pictures and sounds from outside

Use only public domain, CC0 or clearly licensed material, and credit it in
`valley/public/`. Photographs are for reference: study the shapes, then draw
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
