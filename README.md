# Pocketful of Light

> [!IMPORTANT]
> **🚧 A work in progress.** The game has been written again from the start, so today it is one small valley.
> The rest of the island comes back piece by piece.

**An open world game about exploring an island.** Wander wherever you like, ride the train, and come close
to what you find: mountains, a glacier and a lake, cozy homes, wild flowers and animals, from sunrise to
starlight and from spring to winter. It is hand-drawn and cozy, with no people, no timers and no way to fail.

### ▶ [Play Pocketful of Light](https://anirudh-janga.github.io/pocketful-of-light/)

It runs in a web browser, with nothing to install. Desktop comes first; tablets and phones work too.
On an iPad, *Share → Add to Home Screen* runs it full-screen.

## How to play

| | Mouse and keys | Touch |
|---|---|---|
| **Walk** | WASD, with Shift to hurry | The left stick. Slide past its rim to hurry |
| **Look** | Click and drag, or the left and right arrows | The right stick, or drag anywhere else |
| **Come closer** | Scroll, or + and - | Pinch |
| **Get on or off the train** | You begin on board. While it waits at the station, click the train or the label beside it, or press E | Tap the train or its label |
| **Pet a cow, a sheep, a lamb, a duck, a rabbit, a fox or, in winter, a hare** | Click it, or E when you are beside it. A click from further off calls it over | Tap it, or the button that appears |
| **See the train from outside** | Click the view, scroll back, or press V. The same brings you in again | Tap the view, or pinch |
| **Change the hour** | Turn on the clock on the station platform, or press T | Tap the clock |
| **Change the season** | Bring in the next one at the weather house, on the platform too, or press Y | Tap the weather house |
| **Hush the valley** | Click the nest box on the front of the station house, or press H. The same lets it sing again | Tap the nest box |
| **Sit on a bench** | Click it from in front, or press E. Walk to get up again | Tap it, and push the left stick to get up |
| **Light a lamp, or put it out** | Click one beside the lane when you stand by it, or press E. It goes by the hour again from the next evening or morning | Tap the lamp |
| **Ring the chapel bell** | Click the rope beside the chapel door when you stand by it, or press E | Tap the rope |
| **Ride to a stop** | Open the map and click a stop. It says when the train comes, and the train says when you are there | Open the map and tap a stop |
| **Open the map** | The board on the station platform, the Map button, or M | Tap the board, or the Map button |

Time goes by as it does in real life, so an hour in the valley takes an hour. The clock on the station platform takes you on to another part of the day whenever you like. The valley keeps the hour you left it at. In winter the grass lies under snow, the cattle are indoors, white hares are out, and the lake freezes if the days are cold enough.

## Working on it

Needs Node 22.13 or newer.

```
npm ci
npx playwright install --only-shell chromium
npm run dev        # the game, on a local server
npm test           # every check that needs no browser
npm run build      # the site, into dist/
npm run check      # after a build: plays the game in Chromium
```

Before opening a pull request, commit your changes and run `npm run verify` locally. It runs the tests, builds the site
and checks it in Chromium. Repeat after any changes and include the results in the pull request.
Follow the printed prompt to review the saved pictures with a vision-capable agent.
Fill in the local report and run `npm run review`. See [the review steps](AGENTS.md#agent-visual-review).
On a fresh Linux machine, add `--with-deps` to the browser install command.
Use `SAY=1 npm run verify` to see the renderer and the differences for each picture.

On Apple silicon, give the Podman machine 16 GiB of memory for the browser checks.
Start the machine and run `npm run verify:podman` after `npm ci`.
It runs the tests and build on the Mac, then checks that build in disposable Linux containers.
The demo runs in a virtual desktop so Chromium reports mouse movement correctly.
The demo and catalogue use ARM64. The kept pictures match the x64 version of Chromium's
software renderer. Podman emulates that browser, so the first run downloads two images and
the picture comparisons take longer. No separate browser install is needed for this command.

- [The catalog](https://anirudh-janga.github.io/pocketful-of-light/catalogue.html) shows everything made for the painted game, one thing at a time.
- [The old valley's catalog](https://anirudh-janga.github.io/pocketful-of-light/valley-catalogue.html) shows what was in the 3D valley.
- [AGENTS.md](AGENTS.md) says how the game is built, and the rules for working on it.
- [references/](references/README.md) credits the photographs we draw from, and [public/sound/](public/sound/CREDITS.md) the sounds.

Whatever is merged to `main` is published.
