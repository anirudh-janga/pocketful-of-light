# Working on Pocketful of Light

A painted world of many maps along a railway, with a camera in your hands. You walk in it from above, raise the camera
anywhere to stand inside the same place in true 3D, get to know the people who live there, and come home to a garden of your own. A web game, for the iPhone first,
then iPad and Mac. This file says the rules for working on it. Keep it true: change it in the same pull request as the code.

- [Where we stand](#where-we-stand) · [The work](#the-work) · [The game](#the-game-in-rules-that-do-not-change) · [Based in reality](#based-in-reality)
- [How it is built](#how-it-is-built) · [The studio](#the-studio) · [Writing code](#writing-code) · [Checking your work](#checking-your-work)
- [Pull requests](#pull-requests) · [The old 3D valley](#the-old-3d-valley)

## Where we stand

On 1 January 2027 the game turned from a live 3D valley into this painted world. Until the first wave of the plan is done:

- **The painted game is moving in.** `village.html` with `game/village/` is the village and the endless line seen from above, as in the trial, line for line:
  it is left out of lint until it is made clean. The camera is in `game/camera/` and `game/village/camera.js`. Most of the studio's scripts are still in the project's shared files, `/mnt/project-files/`.
  `plan.context` in `POL.json` says which folder holds what.
- **`catalogue.html` with `game/catalogue/` shows every finished asset by itself,** with the camera's own shaders. A new asset is one entry in
  `game/catalogue/list.ts`, and `npm run thumbs` after a build takes its small picture. An asset is finished only when it is in there. Flowers and what can be set up in the garden come in by themselves, from `flowers.json` and `built.ts`.
  Name the photographs it was made from in `game/catalogue/likeness.ts`, and they are shown beside it.
- **`src/`, `legacy/` and the other pages, that is `index.html`, `valley-catalogue.html` and `style.html` are the old 3D valley.** It stays online only until the painted
  game is at the front door, and is then removed. Do not add to it, mend it or tidy it.

## The work

**`npm run next` prints the story to work on now,** in full, with the standards it must meet. `npm run next -- list` names all that are ready,
and `npm run next -- POL-1016` prints that one. The plan is `POL.json`; read `plan.vision`, `plan.theme`, `plan.context` and `plan.decisions` in it once before you begin.

- **What Anirudh says comes first.** Anything they find odd goes ahead of the next story: a check that shows it, then the mend, then word that it is live.
- **Agents decide.** Choose what best serves the story's vision. Between equals, take the simpler one that can be undone. Say in the pull request
  what was chosen and why. Do not wait for an answer.
- **One story is one pull request.** If it grows, ship the first useful part, and write the rest as a new story.
- **Rough first, then fine.** Something quick to play, then the long renders. Never put a rough thing in the place of a better one.
- **Do not wait.** If a check needs a real phone, a listener or something that comes later, leave it `pending`, say what is missing, and go on.

### Marking the plan

Do it in the same pull request as the work.

- `status` is `todo`, `in_progress`, `blocked`, `done` or `wont_do`. A check is `pending` or `passed`, and `passed` needs a line of `evidence`. Never invent a result.
- A story is `done` when everything that can be checked here has passed. A check that only a real device or Anirudh can answer stays `pending`, is named in `summary`,
  and holds up no other story. Anirudh gives feedback once the plan is built, so do not ask for it along the way. What they or a real device find later goes first.
- `assignee` names a thread that is doing it. Leave such a story to that thread. `after` lists the stories that must be closed first.
- **Never delete a story.** One that will not be done gets `wont_do` and a `decision` with the date and why.
- A new idea starts as a story with a goal, a vision, steps and checks, numbered on from the highest code, with `added` saying whose it is.
- Choices about the whole plan go in `plan.decisions`. What a story measures or learns that others need goes into `plan.standards`.
- The pull request that closes the last open story of a wave gives the wave `finished`, with the date. [MAINTENANCE.md](MAINTENANCE.md) says what
  happens then, in a scheduled task of its own. While a pull request called "Maintenance: …" is open and was changed in the last day, leave its files alone.
- `archive/valley-plan.json` is the plan of the 3D valley, kept whole. A story's `carries` names the old ones whose ideas it takes on. It is large: look up one
  story in it with a script, do not read it from end to end.

## The game, in rules that do not change

- **Every asset holds up at half a metre.** Anirudh asked for the highest quality Blender can give, down to leaves and engine wheels. The standard `asset` says what that means.
- **Pictures can be taken from anywhere,** at any angle and hour. No fixed spots, and no place that says "not here".
- **The scene is set before the camera view is shown.** Nothing ever pops up. Depth of field works like a real lens.
- **It is a real camera.** F-stop, shutter time, ISO, focal length and film each do what they do in life, by the standard `lens`. Automatic is the default, so anyone can just point and shoot.
- **True to the real world, in our own style.** How things are built, sized, move and age is accurate, falling water included. The look stays painted. The standard `real` says how.
- **One map at a time.** Each place along the railway is a map, a page of its own that loads on arrival behind a lovely loading screen and frees all of the last one. So each can hold the best assets. The standard `map` says how. Each place is its own; nothing is used again with new colors.
- **The player builds only at home.** The traveler's house and its huge garden are the one place to plant, build and hang pictures. Everywhere else the world is as its people made it. The standard `garden` says how it should feel.
- **Sunday Garden is part of this game.** Its flowers, flower book and water come here. Read that repository, never change it.
- **People with names,** stories, homes and a day of 24 hours, drawn flat in the look of a hand-painted countryside film. Never name or copy a studio, a film or a character.
- **Doors open and close** for whoever uses them, in both views, and nobody passes through anything solid. The standard `door` says how.
- **The train matters.** Walk through it to the engine, sit at a window, get off anywhere.
- **No timers, scores or failing.** Errands are offered in talk and can be ignored. Coins are a thank you; no place, story or picture is locked behind them.
- **One hand painted everything.** Every asset has the painted look of the villagers, with natural, flowing shapes. Nothing is blocky or like a toy. The standard `look` says how, step by step.
- **The look is a subtle painting.** Cozy and cute before realistic, animals most of all. Calm in large areas, rich when you lean in.
- **Crisp and still from above.** No wind effect over the land in that view; leaves and blades can be told apart. Wind belongs to the camera view and to sound.
- **The traveler is a man or a woman, with a name the player chose.** Never guess "he" or "she" in a line.
- **Smooth before anything else.** If a thing is too heavy, make it lighter or leave it out.
- **Sound is the real world:** recordings of water, wind, birds, animals, tools and trains. Nothing synthesized, nothing shrill.
- **Nothing changes suddenly in view.** Light, weather, places and detail blend.

## Based in reality

The world and its names are made up. What is in it is learned from real things, every time, before anything is modeled.

- **Study first.** At least three real ones from different sides, one very close. Film, if it moves. Write down what the real one has that ours would otherwise miss.
- **Real sizes, joints and movement.** A wheel turns about its axle, a door has hinges, a house stands where a house would.
- **Be inspired, do not copy.** Mix several real examples. No real town, brand, company, person or sign.
- **Licences.** Anything stored here or used in the game is public domain, CC0 or clearly licensed, and credited: photographs in `references/`, by the rules in
  [its README](references/README.md), sounds in `public/sound/CREDITS.md`. Other pictures may be looked at and linked, never stored. The game never uses anything from `references/`.
- **Good sources:** Library of Congress photochroms, iNaturalist (CC0), the National Park Service's sounds and its films on archive.org, single photo pages on Flickr and Geograph. One request at a
  time; if a site refuses, use another rather than a way round. Freesound turns Claude away: do not use it. Never send anything about the owner to another site.

## How it is built

What the first wave brings here, and where it goes. `studio/` holds only the store so far:

```
game/           the painted game: a page, WebGL2 and no drawing library
studio/         Blender and painting scripts that make every picture and model, and the scripts that send and fetch art
art/            manifest.json: the name, hash, size and place of each pack of art. packs/: the packs themselves, for now
public/         sounds and the service worker
references/     photographs to learn from. Never in the game
archive/        the plan of the 3D valley. Never changed
test/  check/   checks without and with a browser
```

- **One place, seen two ways.** Blender models make the tiles of the view from above and the models of the camera. Position and outer size are the same in both, so walking and pictures agree.
- **From above:** each tile has a picture by day, one by lamplight, and a height for each dot, which decides who passes behind what. People and the train are pictures with 16 directions. One WebGL2 context, very few draw calls.
- **Through the camera:** the same context draws the real models. Light is baked for day and for lamplight, and mixed by the hour; nothing is lit live. People are flat drawings that turn to face you.
- **Three layers of detail:** geometry for what has a name, a baked picture for light, and a small shared set of surfaces that the shader lays on close by.
- **Coordinates:** x along the rails, y away from the viewer, z up. The view from above looks down 40 degrees, turned by 30, at 96 dots a unit.
- **Finished art goes through the store.** `npm run art:send -- FOLDER PLACE NAME` packs a folder, and the game finds it at `art/PLACE/NAME/`.
  Every build checks the packs and lays them out in `public/art/`. Never work in there: whatever is not in a pack is taken away. Send art when it is
  finished, not at each try, as git keeps every pack for good.
- **Places, people, errands and trains are data.** One engine reads them, and knows none by name.
- **The state** holds only what cannot be worked out again. It has a version number, and every later version reads the earlier ones.

### Maps, and how to add one

- **Each place is a page of its own:** `village.html`, `home.html`, `garden.html`. Going to another page frees all memory of the last one. No page loads another place.
- **The curtain** (`game/maps/curtain.ts`) closes over the place you leave and opens over the next. To add a place: make its page, put `<div id="curtain">` with its title and a line
  in it and link `game/maps/curtain.css` in the head, so that it is there from the first moment. Call `Curtain.share` as files arrive, `Curtain.open` when everything in the first
  view is there, `freeOnLeaving` once, and `travel` to go on. Add the page to `vite.config.ts`, and to the list of pages in `public/sw.js`.
- **The traveler's own door** in the village (`goHome` in `game/village/game.js`) is the pattern for a way into another map: walk up, the door opens, step over the sill, then `travel`.
  The hour goes along (`game/garden/hour.ts`), and an address such as `village.html#home` says where you come out.
- **What a place remembers** is in the browser's storage under a name of its own, with a version number.

### The garden

- `game/home/` is the room in the traveler's house, drawn by the garden's own engine. `room.ts` describes it, and `studio/garden/room.py` models it from the same numbers: change both. Its frames start empty; `frames.ts` knows where each hangs, `album.ts` reads the camera's album.
- `game/garden/` is the page. `home.ts` describes this garden as data: paths, beds, water, things. The other files know no garden by name.
- `life.ts` has the animals. `studio/garden/life.py` paints each kind on one sheet: a row for each coat and pose, a column for each way it faces.
- `built.ts` lists what can be set up: fences, benches, a summer house. Each is kept as a flower is, with the way it is turned in place of its color. `studio/garden/built.py` paints it from every side.
- `dig.ts` is what the player does to the ground: ponds and paths, as rows of round patches kept like flowers. `Earth.change` lays only the ground round them anew. Whatever cannot live there any more is taken up in the same deed, so one undo brings all of it back.
- Pictures of flowers come and go: `atlas.ts` clears the sheet that was not looked at for the longest time. A picture that must stay is added without `gone`.
- It is not one big picture, because the player changes it. The ground is a map of distances to paths, beds and water (`lay.ts`), covered with painted lawn, soil, gravel
  and pebbles in the shader. Everything that stands is a picture, drawn from far to near in one go (`draw.ts`, `atlas.ts`).
- `flowers.json` is the one list of all flowers, for the game and the catalog. It is written by the studio: do not edit it by hand.
- Grass and flowers part round whoever walks through (`tread.ts`). Nothing else over the land moves.

## The studio

- **Flowers.** A recipe draws each flower petal by petal (`studio/flowers/recipes`), and Blender paints it. In order: `node studio/flowers/export.ts PLANTS all 1 1` writes the shapes,
  once more with `0.6 2` into another folder for the view from above, `studio/flowers/paint.py` makes the portraits of the book and the pictures from above, and
  `studio/garden/pack.py` packs them and writes `flowers.json`. A flower takes about 5 seconds for each. All can be taken up again where they stopped.
- **The garden's things and ground.** `studio/garden/things.py` and `land.py`, packed by the same `pack.py`. They need the village's model kit, still in the shared files: say where with `KIT`.

- Blender runs here as a Python package: `pip install bpy` in an environment of its own. No graphics chip is needed. A machine has 4 cores and 15 GB.
- **One Blender job at a time.** A render of the land takes about 10 GB. The system ends a program that is too large without a word: look for "Killed" in its log.
- **Long renders in parts that can be resumed.** Write each part under a temporary name and rename it when it is whole. Keep unfinished parts in `/mnt/project-files/studio/`: a run may end before they do.
- Known times on 4 cores: the village baked for the camera 14 minutes, its ground 40, mountains 10, one railway carriage 8 to 10, a quick render of a stretch of land 20, the whole village from above 36.
- What goes wrong, and why: a piece modeled inside out bakes black; boxes with smooth normals get dark stains; corners stuck inside another piece are black, so they take the light of their neighbors;
  lamps inside need a fifth of their strength at night; skin turns yellow when bright colors are cut off one by one; strong brush strokes swirl on flat ground.
- Judge every picture beside a photograph, close up, before you call it done. Then look for the weakest spot, and mend that.

## Writing code

- TypeScript, checked strictly, for the game. Python only in the studio. The scripts of the trials come in as they are and are made clean part by part: see the plan.
- **Deciding is pure, drawing is a thin shell.** What decides runs in tests without a browser.
- A file has one reason to change, and stays under about 250 lines. Lines under about 110 characters; the check fails at 160.
- No names of people, places or things in the engine: if it needs one, the description lacks a field.
- The third time something is done by hand, build a tool. Take out what nothing uses.
- Words for names. Comments and text in the game use plain words: no jargon, no boasting.

## Checking your work

| Command | What it does |
|---|---|
| `npm run next` | The story to work on now, with its standards |
| `npm test` | Lint, types, the plan and the rules of the project, without a browser |
| `npm run build` | Builds the site into `dist/` |
| `npm run check` | Plays the built game in a browser, the painted village and the old valley. `-- village` or `-- garden` for one of them alone, about 10 seconds |
| `npm run check -- day` | Lives a whole day in the village: everybody must arrive, on ground that can be walked on. 5 seconds |
| `npm run check -- still` | Plays eight moments picture by picture and finds what flashes. `MOMENT=walking` plays one alone. Not a minute |
| `npm run check -- round` | A ride round the line and a visit to another map: memory stays level and the eye never jerks. Half a minute |
| `npm run check -- draws` | Counts what one picture draws, from above and through the camera. A minute |
| `npm run check -- day --prove` | Puts a fault in on purpose, which the check must find. Also for `still`, `round` and `draws` |
| `npm run closeup -- bakery` | After a build: six standard pictures of one thing in the catalog beside photographs of real ones, as one sheet in `visual-review/closeup/`, for the pull request |
| `npm run thumbs` | Takes the small pictures of the catalog and puts them into the art store. Run it after a build |
| `npm run verify` | All of these for a pull request. If only `POL.json` or a guide changed, it runs the tests alone |
| `npm run art:send -- FOLDER PLACE NAME` | Puts a folder of finished art into the store |
| `npm run sounds -- day` | Cuts a recording again from its original, by its recipe in `check/cut-sounds.cjs` |

- **Look at pictures.** Checks do not see ugliness. Look at iPhone size, upright (390 x 844), then iPad and Mac, by day and by lamplight: three places you chose, and three you did not.
- Stop the game's own clock and step it by hand in a check, so that each run takes the same steps. `check/painted.cjs` has the hands for it.
- A bug gets a check that fails first, then the fix. Never weaken or skip a check to get it to pass.
- When something is moved and should look the same, compare pictures before and after, dot for dot.
- The browser here has no graphics chip. Count what is drawn and fetched, but never claim a speed. Real speed, touch, Safari and sound by ear need a real device: say plainly what was not checked.

### Agent visual review

`npm run verify` keeps the pictures of a run in a fresh folder under `visual-review/`, with a `prompt.md` that says what to look for. `REVIEW_STORY=POL-1016` adds that
story's checks and standards. Look at each picture, write an honest finding for each in `report.json`, and run `npm run review`. A green automated run alone is never a visual approval.
Of the painted village it knows four views so far. A pull request for the painted game also shows its own pictures, before and after, from the same spot.

## Pull requests

- Keep it small: one thing that can be looked over in ten minutes. Move or tidy code in one, change what it does in another. New art counts by what it shows, not by its lines.
- Put in it: what changed for the player first, pictures before and after, costs, what was checked and what was not. Write for a reader who is not a programmer.
- Run `npm run verify` before you open it and after any change. Read the whole diff once as a stranger would, then merge the same day, without waiting.
- An open pull request goes before new work. Look for open branches first, so that no two agents do the same. When `main` moves, merge it in and test again.
- Merging to `main` publishes the site. See that the deployment worked; if a merge breaks the site, revert it first.
- Do not add workflows for checks. The deployment workflow is the only one.

## The old 3D valley

Its last state with a full guide is commit `f46fc09`: `git show f46fc09:AGENTS.md`. The plan removes its code once the painted game is at the front door,
and keeps what the new game uses: recordings, reference photographs, real sizes, and the shapes of the old places in `maps/`. To see it again after that, check out that commit in a folder of its own.
