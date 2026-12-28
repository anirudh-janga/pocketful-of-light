# The closer you look, the more there is

*The core is built and runs in [the demo](DEMO.md). Four stories remain. All plans: [README.md](README.md). How it fits with the rest: [ARCHITECTURE.md](../ARCHITECTURE.md).*

**The direction, from the owner.** Details are made by procedural generation: rules in
code, not models drawn by hand. An object is drawn roughly from far away and gains
detail as the frame gets closer. The engine blends this smoothly, so the player never
sees it happen and the game never stutters.

## What the player should notice

Nothing. A farmhouse across the lake is a clear, simple drawing. Walk up to it and there
are tiles, then the nail in a shutter, then the grain of the wood. At no moment did
anything pop, flicker, or pause.

## How it works today

| Part | Its one job | File |
|---|---|---|
| Recipe | Turns a look, a seed and a level into shapes. Knows nothing of the camera | one for each object, in `src/things/` |
| Shaper | The tools a recipe draws with. Marks each part with its level and the spot it grows from | `src/core/shape.ts` |
| Sizer | How many dots tall is it, and so how much detail | `src/detail/sizer.ts` |
| Maker | Makes shapes in the background, in up to three threads | `src/detail/maker.ts` |
| Store | Keeps and shares shapes. The nearest are made first | `src/detail/store.ts` |
| Crowd | Draws all that share a shape together, and grows the parts in | `src/draw/crowd.ts` |
| Pace | How much this machine can draw | `src/draw/pace.ts` |

### Finer adds, it never replaces

| Level | Fully there at | What it holds | A house | A fox |
|---|---|---|---|---|
| 1. Far | up to 25 dots tall | Outline and main colours | Walls, roof, chimney | Body, head, tail, colours in the right place |
| 2. Middle | 60 | Parts you can name | Windows, door, shutters, beams | Ears, legs, muzzle, bib, stockings |
| 3. Near | 320 | What each part is made of | Single tiles, boards, stones, panes, hinges | Eyes, nose, toes, whiskers, tufts at the edges |
| 4. Close | 1,200 | Wear and touch | Grain, nails, moss, chips, spider's web | Fur in layers, wet nose, light in the eye |

This is what each level is *for*. Few of today's objects fill the last two yet.

- **Dots on the screen decide.** Distance, size and zoom all count, so zooming in on a far church is the same as walking to it. Turning your head changes nothing.
- **Real rules, small real faults.** How bricks are laid, how tiles overlap, how fur lies. The numbers come from the real thing, with a source, in `test/standards.ts`.
- **Each part has its own dice,** so adding a doorknob never moves a window.
- **Blending follows your movement, not a clock.** Stand still and nothing changes. Only a shape that arrives late grows in by itself, over about a second.

### Ways to blend

| Way | For | Today |
|---|---|---|
| **Grow in** | Nails, tiles, whiskers: a part rises out of its surface | Used for every object |
| **Fade the marks** | Grain, joints, speckles | Used on the ground |
| **Slide** | Curves getting rounder: each point moves to its own place | Not built |
| **Melt** | Leaves and flowers only, as a last choice | Not needed so far |

## The stories

- [x] **1. The core.** Recipes in four levels, made in the background, blended by size on the screen. The catalogue holds any level with **Detail** or the key D.
  - *Checks:* the same seed gives the same shape; finer levels leave the rougher ones alone (`test/shapes.ts`); turning away and back gives the same picture, and a tiny step a small change (`check/demo.cjs`).
- [ ] **2. See what it costs.** *I want to judge each level, and know what it asks of the computer.*
  - The catalogue shows triangles, time for a frame and what is still being made, and has a slider from far to close.
  - *Checks:* the sizer has a test of its own for distance, zoom and screen. A walk towards one object, in tiny steps, fails if any step changes the picture more than walking alone would.
- [ ] **3. One farmhouse, all the way.** *I want to walk up to a door and keep finding more.*
  - The farmhouse is in the world already. Its levels 3 and 4 are filled from photographs: laid stone, hinges and nails, grain, moss, a worn step.
  - Curves *slide*, if growing in is not enough for them.
  - *Checks:* level 1 seen from afar has the average colour of level 4. The outline stays within a dot or two through each blend.
  - It is the example for every home after it, so the owner sees it before others follow.
- [ ] **4. Room for a whole island.** *I want no hitch, ever.*
  - The store has a total. Close levels are let go when you leave, oldest first. Today it keeps all it has made.
  - Shapes are asked for by where you are heading. Handing them to the graphics chip is held to about 2 thousandths of a second a frame. Today it takes three shapes a frame, whatever their size.
  - If too much is close at once, the least important waits. The middle of the frame wins.
  - *Checks:* a run through the village and a sudden zoom stay within the time and the total. Needed before [ISLAND.md](ISLAND.md) story 2.
- [ ] **5. As much as the computer can do.** Levels of quality measured on real computers, the owner's M5 Max among them. See story 3 of [DESKTOP.md](DESKTOP.md).

Which objects are drawn next is in [README.md](README.md). Each one uses this as it is.

## What could go wrong

| Risk | What we do |
|---|---|
| Fine lines crawl or shimmer as you move | Fade marks before they are smaller than a dot; pale, thin new lines |
| Everything looks computer-made: too even | Real rules, small real faults, and different choices for each house |
| Details for their own sake | A level is kept only if it makes a better picture |
| Real speed cannot be measured where the game is built | Count what is drawn, and ask the owner to try it |

What has gone wrong before, and what stops it, is in `src/catalogue/oddities.ts`.
