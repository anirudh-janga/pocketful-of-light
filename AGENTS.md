# Working on Inkwell Railways

A cozy game: you are a photographer on a hand-drawn island. Ride the trains,
get down, walk about, and take pictures. It is
played mostly on an iPad, in Safari. This file is for whoever works on it next.

## The game, in rules that do not change

- First person, with a camera: ride any train, get down, walk anywhere dry, take pictures (PHOTOGRAPHER.md). The views that follow a train from outside stay too. No timers, scores or failing. You never see your own body.
- **Never any people**, not even far away. Life is shown by animals, washing, smoke and lit windows.
- The look is a hand-drawn 1970s Alpine animation: clear colour, fine pencil outlines, detail you can lean in to. Not brush strokes, not photographs. The island map is the one thing drawn in 8-bit style. Never name or copy a studio, film or character.
- Grass and cozy homes matter most.
- **Five trains**, each with its own body, interior and moving parts. Make an existing one better before suggesting a sixth.
- Every place has its own buildings, station, colours, landmark and animal. Nothing is reused with a new coat of paint.
- Sound is the world outside: real recordings of water, wind and birds. No horns, tones or generated effects. The train is quieter than the nature round it.
- Nothing changes suddenly in view: trees, light and places blend.

## Where things are

```
valley/index.html, src/shell.js   the page that stays: sound, journeys between places
valley/ride.html,  src/main.js    the game, showing one place (?at=<id>)
valley/src/lib/                   libraries: landforms, house, weather. No knowledge of any place
valley/src/isles/<id>/            one place: land.js, layout.js, homes.js, index.js. Data and drawings only
valley/src/isles/here.js          which place this page shows
valley/src/land.js, track.js, village.js, woods.js, haunts.js   turn a place into numbers
valley/src/ground.js, water.js, trees.js, homes.js, fauna.js…   draw those numbers
valley/src/trains/, rooms/        the five trains and their interiors
valley/src/walk.js, gangway.js     where you can walk, as numbers; feet.js is getting on and off
valley/src/moorings.js, voyage.js where you can row, and time on the water
valley/src/world.js               puts it together; camera.js, photo.js, journal.js, map.js are the player's side
valley/test/                      checks that need no browser
valley/check.cjs                  checks in a real browser
```

Dependencies point one way: **lib → places → layout → drawing → world → main**.
`npm test` fails if a library or a place imports the engine. A place that needs
something from the engine is handed it as an argument.

### One job each

- A file has one reason to change. If you need "and" to say what it does, split it.
- Layout modules hold only numbers and run in Node. Drawing modules make meshes and decide nothing about where things stand.
- Look in `lib/` first. When a second place needs the same thing, move it to `lib/`; do not copy it.
- Never write `if (HERE === 'somewhere')` in the engine. Add a field to the place's description, with a default that leaves the others alone.
- `dice(seed)` gives the same numbers every time, in order. One more call moves everything after it, so give new features their own dice.

## Adding or changing a place

1. Write down in `ISLAND.md` what makes it unlike the others.
2. Look up the real thing, and note sizes and sources in `valley/test/standards.mjs`.
3. Make `valley/src/isles/<id>/`, list it in `isles/here.js`, and set `open: true` in `places.js`. Copy the shape of the newest place.
4. `npm test <id>` until it passes, then look at it: day, sunset and night, from the train and from above.

It must have a tunnel (journeys arrive by it), at least five buildings of its
own besides the station, a `landmark` seen from the line, an animal, and two
`moments` for the journal.

If you change the engine, `node valley/test/fingerprint.mjs` prints a code for
every part of Edelbrook. Compare before and after; it should only change on purpose.

## Checking your work

| Command | What it does | Time |
|---|---|---|
| `npm test` | Lint, island rules, every place measured | seconds |
| `npm run build` | Builds the site into `dist/` | seconds |
| `npm run check` | Plays the built game in a browser, about 60 checks. Add `-- stories`, `-- front` or `-- places` for one part, and `TO=<id>` for one place | 1 to 2 minutes |
| `npm run dev` | Serves the game while you work | |

- Test against the **real world**, not only against the code: gradients, curves, heights and widths come from cited sources. One unit is about 3 metres. Record a source beside any figure you add.
- A bug gets a check that fails first, then the fix.
- `valley/test/reach.mjs` walks out from every station by the same rules as the player. Every door and viewpoint must be reachable.
- `valley/test/shores.mjs` looks for water in the wrong place: land in a lake, streams shut off or buried, lakes that spill, boats over land. If somebody spots another oddity, teach it there.
- Never weaken or skip a check to get it to pass.
- **Look at pictures.** Checks do not see ugliness. Judge by day and by night, at iPad and phone size.
- Say plainly what was not checked. Sound by ear and speed on a real iPad cannot be checked here.

## iPad

- One place is drawn at a time, in a frame that is thrown away on leaving, so its memory comes back.
- Merge small shapes (`Solid`), use instances for grass, flowers and trees, and split by tiles so what is out of view costs nothing.
- `main.js` lowers quality step by step if frames are slow. Pictures always get full quality.
- Buttons are at least 44 px, and stay clear of the rounded corners.

## Pictures and sounds from outside

Use only public domain, CC0 or clearly licensed material, and credit it in
`valley/public/`. Photographs are for reference: study the shapes, then draw
them. Respect a site's robots.txt and rate limits. Never send anything about
the owner to another site.

## Pull requests

- One story, one pull request, from a branch. The story and its acceptance criteria are in `PHOTOGRAPHER.md`, `VALLEY.md`, `TRAINS.md` or `ISLAND.md`; tick it in the same pull request.
- Merge only when `npm test`, `npm run build` and `npm run check` all pass. Merging to `main` publishes the site.
- Write for a reader who is not a programmer: short, plain, what changed for the player first.

Comments and text in the game follow the same voice: plain words, no jargon, no boasting.
