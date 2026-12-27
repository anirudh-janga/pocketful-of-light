# Inkwell Railways

> [!IMPORTANT]
> **🚧 A work in progress.** The island is still being built and drawn, and keeps getting better.
> Expect unfinished places, rough edges and things that change from one visit to the next.

**An open world game about a photographer exploring an island.** Wander wherever
you like, ride the trains, row out on the water, and take pictures of what you find: mountains
and lakes, harbours, tulip fields, snowbound cabins, wild flowers and animals, from sunrise
to starlight.

It is hand-drawn and cozy. There are no people, no money, no timers and no way to fail.
It runs in a web browser, with nothing to install. Desktop comes first; it also
works on tablets and phones by touch.

### ▶ [Play Inkwell Railways](https://anirudh-janga.github.io/train-game/)

On an iPad, *Share → Add to Home Screen* runs it full-screen.

## How to play
- **Ride:** pick a train, on the map or from the bar, and how to see it: alongside, ahead, from the window, inside, by the line or from above.
- **Get down:** trains wait at the station. Press **Get down**, or choose **On foot** to be let off at the next stop.
- **Walk:** use the arrow keys or WASD (hold Shift to hurry), or the thumb stick. Grass and flowers lean out of your way. Go anywhere dry.
- **Move about on board:** choose **Inside** and walk up and down the room, sit by a window, or lean in to look at the tables.
- **Climb aboard:** stand beside a waiting train and press the button. On the platform it tells you which train is next.
- **Take a boat:** stand beside a rowing boat and row it with the thumb stick, or take a trip on a steamer, sailing boat or fishing boat. Step ashore wherever it is dry.
- **Look:** drag to look around. Scroll or pinch to come closer. Turn the view into a carriage and you step inside it; zoom right out to leave.
- **Explore:** open the **Map** to go to another town or village.
- **Take a picture:** press the red button, or Space. **Camera** has zoom, height, tilt, a soft background, frame shapes and *Hold the moment*.
- **Light:** tap the clock to choose an hour, hold the light or let time pass. A day takes twelve minutes.
- **Album:** pictures stay on your device. Save, share or delete each one.
- **Journal:** fills in as you photograph things, with special moments to find and letters from the animals.

## A made-up island, drawn from the real world
The island, its cities, towns and villages are fictional. You will not find them on a
map. But they are based in reality: trains, homes, boats, animals, trees and flowers are
drawn with real ones as inspiration, from photographs and real sizes. The
[photographs we keep](references/README.md) are credited there.

## The island
Seven places are open, each with its own homes, station, landmark and animals:
**Edelbrook** (lakes and tea gardens), **Port Marigold** (a harbour city),
**Windmere** (windmills and tulips), **Coppermill** (copper roofs in an autumn
forest), **Snowbell** (cabins under the northern lights), **Saltwhistle**
(painted huts by the sea) and **Lavender End** (honey stone farms in purple
fields). **Lanternfall** and **Highcrown** are still to come.

Today you explore one place at a time and travel between them by train or by the map.
We are working towards one island you can walk right across, joined up by its railway.

Next: trains that travel from town to town on routes of their own, animals with finer detail that notice you as you walk, a simple
point-and-shoot camera, and homes worth a close look. See [the plans](plans/README.md).

## The catalogue

[Look at everything in the game, one thing at a time](https://anirudh-janga.github.io/train-game/catalogue.html): every train
and carriage, home, boat, animal, tree and flower. Turn it, come closer, change the time of day, and press a
button to see each thing it can do.

## Development
```
npm install
npm run dev        # the game, on a local server
npm test           # measures every place on the island, in seconds
npm run build      # static site in dist/
npm run check      # after a build: plays the game in a real browser and tests it (needs Playwright)
```
The game lives in `valley/`. Start with [AGENTS.md](AGENTS.md), which explains how
to work on it, [ARCHITECTURE.md](ARCHITECTURE.md), which explains how it is put together, and [plans/](plans/README.md), which says what is finished and
what comes next. [references/](references/README.md) holds the photographs we draw
from, each with its own licence and credit.

Pushes to `main` deploy to GitHub Pages through `.github/workflows/deploy.yml`.
