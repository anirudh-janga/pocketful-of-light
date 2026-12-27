# Inkwell Railways

A cozy, hand-drawn game about following trains through a mountain valley and
taking pictures. Snow-capped mountains, a lake that mirrors them, streams, a
hillside village, tea gardens, wild flowers and eighteen kinds of small animal,
from sunrise to starlight. There are no people, no money and no way to fail.
Built for iPad in Safari; it also works on a phone or with a mouse.

### ▶ [Play Inkwell Railways](https://anirudh-janga.github.io/train-game/)

On iPad, *Share → Add to Home Screen* runs it full-screen.

## How to play
- **Follow a train:** pick one of five, and how to follow it: alongside, ahead, from a window, by the line or from above.
- **Look:** drag to look around, pinch to come closer.
- **Take a picture:** press the red button, or Space. **Camera** has zoom, height, tilt, a soft background, frame shapes and *Hold the moment*.
- **Light:** tap the clock to choose an hour, hold the light or let time pass. A day takes twelve minutes.
- **Album:** pictures stay on your device. Save, share or delete each one.
- **Journal:** fills in as you photograph things, with special moments to find and letters from the animals.

## Development
```
npm install
npm run dev        # the game, on a local server
npm test           # measures every place on the island, in seconds
npm run build      # static site in dist/
npm run check      # after a build: plays the game in a real browser and tests it (needs Playwright)
```
The game lives in `valley/`. Start with [AGENTS.md](AGENTS.md), which explains how
it is put together. The plans are in [VALLEY.md](VALLEY.md), [TRAINS.md](TRAINS.md),
[INTERIORS.md](INTERIORS.md) and [ISLAND.md](ISLAND.md).

Pushes to `main` deploy to GitHub Pages through `.github/workflows/deploy.yml`.
