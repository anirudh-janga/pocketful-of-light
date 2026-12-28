# Pocketful of Light

> [!IMPORTANT]
> **🚧 A work in progress.** The island is still being built and drawn, and keeps getting better.
> The game has just been written again from the start, so today it is one small valley. The rest of the island comes back piece by piece.

**An open world game about a photographer exploring an island.** Wander wherever
you like, ride the train, and take pictures of what you find: mountains, a glacier and a lake,
cozy homes, wild flowers and animals, from sunrise to starlight and from spring to winter.

It is hand-drawn and cozy. There are no people, no money, no timers and no way to fail.
It runs in a web browser, with nothing to install. Desktop comes first; it also
works on tablets and phones by touch.

### ▶ [Play Pocketful of Light](https://anirudh-janga.github.io/pocketful-of-light/)

On an iPad, *Share → Add to Home Screen* runs it full-screen.

## How to play
| | Mouse and keys | Touch |
|---|---|---|
| **Walk** | WASD, with Shift to hurry | Hold the lower left of the screen and slide |
| **Look** | Click once, then move the mouse; Esc gives it back. Or drag, or the left and right arrows | Drag |
| **Come closer** | Scroll, or + and - | Pinch |
| **Take a picture** | Space, or click while the mouse looks round | The red button |
| **Get on or off the train** | You begin on board. E, while it waits at the station | The button that appears |
| **See the train from outside** | V, on board | The button |
| **Change the hour, the season** | T, Y | The buttons at the top |
| **Album, sound** | B, M | The buttons at the top |

A day takes twelve minutes. Pictures stay on your own device, in the album, where you can save or throw away each one.

## A made-up island, drawn from the real world
The island, its cities, towns and villages are fictional. You will not find them on a
map. But they are based in reality: trains, homes, boats, animals, trees and flowers are
drawn with real ones as inspiration, from photographs and real sizes. The
[photographs we keep](references/README.md) are credited there.

## The island
You can explore **Firnmere**: a lake under a glacier, a village, meadows with cows, and one small railway round it all.

The seven places of the first game (Edelbrook, Port Marigold, Windmere, Coppermill, Snowbell, Saltwhistle and Lavender End) are
[kept as maps](maps/README.md) and will return as parts of one island you can walk right across. See [the plans](plans/README.md).

## The catalogue, for whoever works on the game
**<https://anirudh-janga.github.io/pocketful-of-light/catalogue.html>**

Everything in the game, one thing at a time: objects, animals, pieces of land, light, sky and seasons. Each says whether it is in the
world, ready to be let in, or still a sketch.
Turn it, come closer, change the hour and the season, ask it to do each thing it can, and hold its detail at any level.
Under "Oddities" are the things that have looked wrong, and what stops them. Players are not shown the way there.

Adding [`?gate`](https://anirudh-janga.github.io/pocketful-of-light/?gate) to the address of the game brings up a list of what is let in to the world.

## Development
```
npm install
npm run dev        # the game, on a local server
npm test           # types, and every rule that needs no browser, in half a minute
npm run build      # static site in dist/
npm run check      # after a build: plays the game, opens the whole catalogue and checks the art style in a real browser (needs Playwright)
```
It is written in TypeScript with Three.js, and needs Node 22.6 or newer. Start with [AGENTS.md](AGENTS.md), which explains how
to work on it, [ARCHITECTURE.md](ARCHITECTURE.md), which explains how it is put together, and [plans/](plans/README.md), which says what is finished and
what comes next. [src/style/](src/style/README.md) is the art style by itself, for use in other projects too. [references/](references/README.md) holds the photographs we draw
from, each with its own licence and credit.

Pushes to `main` deploy to GitHub Pages through `.github/workflows/deploy.yml`.
