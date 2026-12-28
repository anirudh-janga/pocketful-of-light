# Code that is easy to work on

*TypeScript and the new structure are done. Three small stories remain. All plans: [README.md](README.md). Working rules: [AGENTS.md](../AGENTS.md).*

**The decision, from the owner.** Use TypeScript, and keep the code easy to follow: small
files with one job, shared parts in libraries, checks against the real world.

## Done with the rewrite

- [x] **TypeScript, checked strictly,** for all of `src/` and `test/`.
- [x] **One job for each file,** and folders that may only use certain others. `test/project.ts` fails if one breaks this.
- [x] **Readable lines.** Lint and a limit on length are part of `npm test`. The aim is 110 characters; the check fails at 160.
- [x] **Things that describe themselves,** a lifecycle and a gate, instead of lists of special cases ([ARCHITECTURE.md](../ARCHITECTURE.md)).

## The stories

- [ ] **1. The old drawings go, one by one.** *I want one way of making things.*
  - `legacy/` is JavaScript, only for the catalogue. When a thing has been drawn again and the owner likes it better, its old drawing is deleted in the same pull request.
  - When the last one goes, so do the folder, `src/catalogue/sketches.ts` and `test/standards-old.mjs`.
  - *Checks:* nothing outside the catalogue reads `legacy/`, as today.
- [ ] **2. Trains without names in the engine.** *I want a second train to be a new file, and nothing else.*
  - `src/player/photographer.ts` knows today's train by name: its carriage, seat and lengths. A train should say itself where its doors, seats and floors are.
  - Do this before the second train ([TRAINS.md](TRAINS.md)).
  - *Checks:* no file in `src/player/` or `src/world/` names a train or a carriage. A pretend train in a test can be ridden.
- [ ] **3. Shorter lines.** The check comes down from 160 characters to 110, as files are worked on.

## Not planned

- **A game engine** such as Unity or Godot, or **a physics engine**. The reasons are in [ARCHITECTURE.md](../ARCHITECTURE.md#frameworks).
- **Animals modelled by hand in a 3D tool.** That trial is on hold, because details come from procedural generation ([ENGINE.md](ENGINE.md)). The owner can ask for it again.
