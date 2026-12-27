# Code that is easy to work on

*Planned, not started. All plans: [README.md](README.md). Working rules: [AGENTS.md](../AGENTS.md).*

**The decision, from the owner.** Use TypeScript, and make the improvements
below. The player should notice nothing, except that later stories come out better.

## Where we are

- About 3,800 lines of JavaScript in 91 files, with Three.js for 3D and Vite to build. No game engine, on purpose: the look is our own, and the page stays light.
- **Lines are far too long.** More than 1,100 are over 200 characters. Several functions sit on one line, so it is hard to read, to review, and to change one thing without touching another.
- **Mistakes show up late.** A wrong name or a missing number is found only by running the game.
- **Every shape is made in code.** Good for buildings and trains. Slow and limiting for animals seen from close by.
- Some files do too much: `fauna.js`, `track.js`, `main.js` and `camera.js`.

## The stories

- [ ] **1. Readable lines.** *I want to open any file and follow it.*
  - A formatter (Prettier) sets one style, with lines of about 110 characters, and `npm test` fails if a file is not in it.
  - Formatting only, in one pull request with no other change. The built game is the same: `fingerprint.mjs` matches, and all checks pass.
  - Names of one letter are then replaced by words, file by file, as files are worked on.
  - *Do this when no other work is open,* because it touches every file.
- [ ] **2. TypeScript, set up.** *I want mistakes caught while typing.*
  - TypeScript with strict checking. `.ts` and `.js` files live side by side, and Vite builds both as it does now.
  - `npm test` runs the type check. The tests, which load the game's files in Node, still run in seconds.
  - The shapes everything else depends on are written down as types: a place, a train, a room, an animal, a lake, a viewpoint, something seen in a picture.
  - `util`, `lib/` and one small place are moved over as the example to follow.
- [ ] **3. TypeScript, everywhere.** *I want the whole game checked.*
  - Moved in the order things depend on each other: `lib/`, places, layout, drawing, world, then the player's side. One pull request for each group.
  - All new files are TypeScript from story 2 on, and a file that gets real work is moved first.
  - No `any` left without a comment saying why. At the end, a `.js` file in `valley/src` fails the check.
- [ ] **4. One job for each file.** *I want to know where to look.*
  - `fauna.js` becomes habits by group, noticing, and placing in the scene (before Photographer 4).
  - `track.js` becomes numbers, bed, rails and bridges (with [TRACK.md](TRACK.md)).
  - `main.js` hands out input, quality and buttons to files of their own (with [DESKTOP.md](DESKTOP.md)). `camera.js` gives each way of looking its own file.
  - `fingerprint.mjs` matches before and after each split.
- [ ] **5. One animal, modelled.** *I want a fox that holds up when it fills the picture.*
  - A trial: the fox, made in Blender or a tool like it, and loaded as a small file. Set beside the one made in code, and beside [photographs](../references/README.md#wildlife).
  - It must take our pencil outlines and light, move smoothly, stay small and cute, and be under about 200 KB.
  - Made by us or under a licence that allows it, and never copied from a film or another game.
  - The owner chooses from pictures. If the model wins, the other animals follow in Photographer 4. If not, they stay in code.

## Order

Stories 1 and 2 come before any other work, because the track and railway will
change a lot of code. Story 3 goes along with everything after that. Story 5 comes
next, before the small things in [DETAILS.md](DETAILS.md), because it decides how animals are made.

## Not planned

- **A game engine** such as Unity or Godot. We would build almost everything again, and their web versions are heavy to load.
- **A physics engine.** Walking, boats and trains need only simple rules, which are predictable and easy to test.
