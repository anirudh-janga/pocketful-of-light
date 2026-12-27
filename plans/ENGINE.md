# The closer you look, the more there is

*Planned, not started. All plans: [README.md](README.md). What needs better details: [DETAILS.md](DETAILS.md). Quality for strong computers: story 3 of [DESKTOP.md](DESKTOP.md).*

**The direction, from the owner.** Details are made by procedural generation: rules in
code, not models drawn by hand. An object is drawn roughly from far away and gains
detail as the frame gets closer. The engine blends this smoothly, so the player never
sees it happen and the game never stutters.

## What the player should notice

Nothing. A farmhouse across the lake is a clear, simple drawing. Walk up to it and there
are tiles, then the nail in a shutter, then the grain of the wood. At no moment did
anything pop, flicker, or pause.

## Where we are now

| Thing | Far and near today |
|---|---|
| Grass | Blades thin out with distance and grow in one by one. The best example we have |
| Flowers | A near and a far shape, melting from one to the other through a fine speckle |
| Trees | A near and a far shape, blended with distance |
| Fine marks on the ground | Fade before they get too small to see (`fine()` in `ground.js`) |
| Homes, stations, landmarks | One shape at every distance, joined into large pieces of the town |
| Trains, boats, animals | One shape at every distance |
| Everything | Built once, when a place opens |

So homes, trains and animals are drawn finer than needed far off, and not nearly fine
enough at arm's length. One view of Edelbrook is about 5.7 million triangles. A carriage is 16,000
to 24,000 of them and a cow about 4,600, so there is room for much more close by.

## How it works

### 1. A recipe, not a model

Each object is a recipe: given a **seed**, a few **choices** (how wide, which roof, how old) and a **level of
detail**, it makes the shape. The same three always make exactly the same thing.

- **Real rules make the details.** How bricks are laid, how tiles overlap, how leaves are set round a stem, how fur lies.
  The numbers come from the real thing, with a source, in `valley/test/standards.mjs`.
- **Random only within what is real.** A tile may be a little crooked or missing. It is never the wrong size.
- **Each part has its own dice.** Its seed comes from the object's seed and the part's name. Adding a doorknob
  never moves a window, and a closer look never deals the numbers again.

### 2. Finer adds, it never replaces

| Level | What it holds | A house | A fox |
|---|---|---|---|
| 1. Far | Outline and main colours | Walls, roof, chimney | Body, head, tail, colours in the right place |
| 2. Middle | Parts you can name | Windows, door, shutters, beams | Ears, legs, muzzle, bib, stockings |
| 3. Near | What each part is made of | Single tiles, boards, stones, panes, hinges | Eyes, nose, toes, whiskers, tufts at the edges |
| 4. Close | Wear and touch | Grain, nails, moss, chips, spider's web | Fur in layers, wet nose, light in the eye |

Each level keeps everything in the one before: same place, size and colour. Level 1 is made to match the *average*
of what the finer ones show, so that a tiled roof far away has the colour of its tiles, joints included.

### 3. How large it looks decides, not how far it is

The engine works out how tall a thing is **in dots on the screen**. That takes in distance, its size, the camera's zoom and how sharp
the screen is, all at once. Zooming in on a far church is the same as walking to it.

First numbers to try, to be settled by looking: level 2 from about 40 dots high, level 3 from 250, level 4 from 1,000. For something
large, like a long building, each part is judged by itself: the door in front of you is close, the far end is not.

It never depends on which way you look. Turning your head changes nothing.

### 4. Four ways to blend

Use the first that suits.

| Way | For | How |
|---|---|---|
| **Fade the marks** | Grain, joints, fur, speckles | The pattern gets fainter before it is too small to see |
| **Grow in** | Nails, tiles' edges, moss, whiskers | A small part rises out of its surface from nothing |
| **Slide** | Curves getting rounder | Each point of the fine shape starts on the rough one and moves to its own place |
| **Melt** | Leaves and flowers only | One shape dissolves into the other. Last choice, as it can look like speckle |

- **Blending follows your movement, not a clock.** Stand still and nothing changes. Step back and it goes back the same way.
- **A wide overlap.** A blend is spread over a long approach, so no single step shows. Levels start and stop at slightly different
  sizes, so standing on the edge does not make it flicker.
- **If a level is not ready in time**, it comes in softly over about a second. This is the only time a clock is used.
- **Pencil outlines** belong to it too. A new line starts thin and pale. Lines closer than a few dots are left out, or
  a detailed wall turns black.
- **Shadows** use a steady, simpler shape, so they do not twitch as the details come.

### 5. Never a stutter

- **Ahead of time.** The engine makes a level before you reach it, going by where you are heading.
- **Off to the side.** Shapes are worked out in a second thread (a web worker), so the picture never waits for them.
- **A small helping each frame.** Handing finished shapes to the graphics chip is held to about 2 thousandths of a second
  per frame. The rest waits for the next one.
- **Nearest and largest first.**
- **Shared and thrown away.** Things made alike share one shape. Close levels are kept while there is room and let go when you leave, oldest first.
- **A total to stay within.** If too much is close at once, the least important details wait. The one in the middle of the frame wins.

### 6. More for a strong computer

The level is the same idea with a different total. A strong computer gets larger totals, so levels 3 and 4 begin
earlier, reach more things and hold more parts. A weaker one gets less. The chip is not guessed from its name, which
browsers do not tell reliably: the game tries a step up and keeps it if it stays smooth. You can also choose.

**Saved pictures wait for the best.** When you press the shutter, everything in the frame is finished at its finest first, on any computer.

## The parts of the engine

One job each, with numbers kept apart from drawing. New files, in TypeScript.

| Part | Its one job |
|---|---|
| Recipes, one file for each object | Turn a seed, choices and a level into shapes. Know nothing of the camera |
| Sizer | How many dots tall is it, and so which level and how far through the blend. Numbers only, runs without a browser |
| Workshop | Makes shapes in the second thread, in order of need |
| Store | Keeps, shares and throws away. Holds to the total |
| Blender | Shows the blend on the screen, the four ways above |

An object says what it is and what its levels hold. It never does its own blending.

## The stories

- [ ] **1. See it and measure it.** *I want to judge each level by itself.*
  - The catalogue gets a slider from far to close that keeps the thing the same size on screen, buttons to hold one level, and a readout of triangles, time per frame and what is being made.
  - *Checks:* the sizer is tested without a browser: distance, zoom and screen give the level they should, and turning gives no change.
- [ ] **2. One farmhouse, all the way.** *I want to walk up to a door and keep finding more.*
  - One Edelbrook farmhouse as a recipe with four levels, from photographs, using *grow*, *slide* and *fade*.
  - Seen in the catalogue and in its place in the game, day and night.
  - *Checks:* the same seed gives the same house every time; finer levels keep every part of the ones before; the outline stays within a dot or two through each blend.
- [ ] **3. The workshop.** *I want no hitch, ever.*
  - Shapes made in a second thread, ahead of you, within the time and the total. Leaving a place gives back its memory.
  - *Checks:* a run through a town, and a sudden zoom, never spend more than the allowed time on one frame; the store never goes over its total; a level that comes late arrives softly.
- [ ] **4. A living thing.** *I want a fox that holds up when it fills the frame.*
  - The fox as a recipe, with fur in layers. Its levels blend while it walks.
  - *Checks:* no level changes how it moves or where its feet are.
- [ ] **5. Every home and landmark**, one town in each pull request.
- [ ] **6. Trains, boats and bridges.** Rivets, grain, brass and rope, with the moving parts still moving.
- [ ] **7. Animals, trees and flowers.** Trees and flowers change from two shapes to the same system. Speckled melting goes where another way works.
- [ ] **8. As much as the computer can do.** With Desktop 3: levels of quality, measured on real computers, the owner's M5 Max among them. Saved pictures wait for the finest level.

Stories 1 to 3 are the engine. Nothing else moves over until the farmhouse is right and the owner has walked up to it.

## How we know it is smooth

- **Creep closer.** A test walks the camera towards an object in tiny steps and compares each picture with the next. The change must be no
  larger than walking alone gives. It fails first on a sudden swap, to prove it can see one.
- **Stand still.** The camera stays, time stops, and two pictures must be the same, dot for dot, with all levels ready.
- **Turn round and come back.** The same view gives the same picture.
- **There and back.** Walking away retraces walking closer.
- **By eye.** The owner tries it. The computers that build the game have no graphics chip, so real speed and the feel of it cannot be tested there.

## What could go wrong

| Risk | What we do |
|---|---|
| Fine lines crawl or shimmer as you move | Fade marks before they are smaller than a dot; pale, thin new lines |
| Homes are now joined into big pieces, which is quick to draw. Splitting them costs speed | Far homes stay joined. Only the few near you are drawn separately |
| Everything looks computer-made: too even | Real rules, small real faults, and different choices for each house |
| Details for their own sake | A level is kept only if it makes a better picture |
| A lot of work before anything shows | One farmhouse first, seen by the owner, before the rest |

## Still to decide

- **The modelled fox** (story 5 in [CODE.md](CODE.md)). That trial was for a model made by hand in a 3D tool. This direction makes shapes from rules, so the
  trial is on hold, and story 4 here takes its place unless the owner says otherwise.
- **State apart from behaviour**, as pure functions, for how things act. Talked about and recommended, not yet agreed.
