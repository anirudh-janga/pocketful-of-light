# Inkwell Railways

A cozy, hand-drawn game about a photographer on a railway island. Ride any of
five trains, get down at the station, walk through the meadows and lanes to
anybody's door, and take pictures of what you find: mountains and lakes,
harbours, tulip fields, snowbound cabins, wild flowers and animals, from sunrise
to starlight. There are no people, no money, no timers and no way to fail.
Built for iPad in Safari; it also works on a phone or with a mouse and keyboard.

### ▶ [Play Inkwell Railways](https://anirudh-janga.github.io/train-game/)

On iPad, *Share → Add to Home Screen* runs it full-screen.

## How to play
- **Ride:** pick a train and how to see it: alongside, ahead, from the window, inside, by the line or from above.
- **Get down:** trains wait at the station. Press **Get down**, or choose **On foot** to be let off at the next stop.
- **Walk:** use the thumb stick, or the arrow keys (hold Shift to hurry). Grass and flowers lean out of your way. Go anywhere dry.
- **Move about on board:** choose **Inside** and walk up and down the room, sit by a window, or lean in to look at the tables.
- **Climb aboard:** stand beside a waiting train and press the button. On the platform it tells you which train is next.
- **Take a boat:** stand beside a rowing boat, or on a jetty for a trip on a steamer or a sailing boat.
- **Look:** drag to look around, pinch to come closer.
- **Explore:** open the **Map** to go to another town or village.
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
it is put together. The plans are in
[PHOTOGRAPHER.md](PHOTOGRAPHER.md), [VALLEY.md](VALLEY.md), [TRAINS.md](TRAINS.md),
[INTERIORS.md](INTERIORS.md) and [ISLAND.md](ISLAND.md).

Pushes to `main` deploy to GitHub Pages through `.github/workflows/deploy.yml`.
