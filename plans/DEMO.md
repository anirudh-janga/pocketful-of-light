# The demo: one valley, built the new way

*Built. All plans: [README.md](README.md). How it is put together: [ARCHITECTURE.md](../ARCHITECTURE.md).*

The game was written again from the start, in TypeScript. Before the island comes back, a small piece of it shows how things
fit together: **Firnmere**, a lake under a glacier, with a village on its west shore and one loop of railway round both.

## What is in it

- [x] **One valley you can walk right across.** Four streams: the river from the glacier, two becks, and the way out.
- [x] **One train on one loop.** You begin on board, by the window, half a minute from the station. It waits at the station; get on, sit by the window, look at it from outside, get off again.
- [x] **A few objects:** farmhouses, station, bridges, lanterns, spruce and maple, wild flowers, cows, and a great deal of grass.
- [x] **A camera and an album.** Pictures from the first game are still in it.
- [x] **Every hour and four seasons.**
- [x] **A gate.** Everything starts in the catalogue. One word in `src/world/admitted.ts` lets it in to the world.
- [x] **A lifecycle.** Things ask to be told as the world is built, and nothing else has to know about them.
- [x] **Detail that grows.** Made in the background, blended by how large a thing looks, with more of it on a strong computer.
- [x] **Oddities written down** in `src/catalogue/oddities.ts`, each with a way to watch it alone.

## Drawn, but not let in yet

Chapel, larch, birch, boulder, fox and duck. Add `?gate` to the address of the game to try them in the world by ticking a box;
that lasts until the page is closed. To let one in for good, change its word in `src/world/admitted.ts`.

## Not in it, on purpose

Boats, the other four trains and their rooms, the other places, the journal, the island map, fireflies and strings of lights.
They are in the catalogue as sketches, to be drawn in detail one at a time.

## What we know is still rough

Each of these has a story in [VALLEY.md](VALLEY.md) or [DETAILS.md](DETAILS.md).

- The fox sits too stiffly, like a wedge. It stays behind the gate until that is mended.
- Wild flowers are few and plain. They should fill a meadow, with leaves and heads worth a close look.
- Close up, needles of the spruce are large, flat stars.
- The end of the glacier, where the river comes out, is a plain step.
- Real speed, the sound by ear and the feel of the mouse have not been tried on a real computer.
