# Inkwell Railways

A cozy 2D pixel-art game about photographing trains. A whole railway is already
running across one huge continent (1536 × 1536 tiles, the same for everyone):
31 scenic lines, some 250 trains carrying passengers, mail, timber, coal, grain,
fish, milk and goods. Ride along, find the moment, take the picture. It follows
your real season, date and time. Built for iPad in Safari; it also works on a
phone or with a mouse or trackpad.

### ▶ [Play Inkwell Railways](https://anirudh-janga.github.io/train-game/)

**Play:** https://anirudh-janga.github.io/train-game/. On iPad, *Share → Add to Home Screen* runs it full-screen.

## How to play
- **Look around:** drag to wander, pinch to zoom. Tap a train, a station or anything else to learn about it.
- **Map:** the whole continent, with every line and train on it. Tap to fly there.
- **Ride:** travel with a train worth seeing; tap again for another.
- **Camera:** a viewfinder over the living world. Drag and pinch to compose (while riding, the train keeps its place in the picture), then press the shutter, or Space. The strip along the bottom names what the picture shows. The shutter turns gold when an assignment is in the frame.
- **Light and weather:** follow the real clock and sky, or choose dawn, golden hour, night, rain or snow from the viewfinder or Settings.
- **Stars:** each picture gets one to five, for how the train fills the frame, whether all of it is in, where the engine sits, the room in front of it, the scenery (bridges, tunnels, shores, mountains, busy platforms, two trains passing) and the light. A tip says what would improve it.
- **Album:** keep your favourites, or save them as images. Photographs stay on your device.
- **Field guide:** 29 trains, places and moments to photograph. Your best stars for each add up to your **renown**, which brings new films (sepia, black and white, dream) and rare trains (the Golden Arrow, the Royal Train, the Aurora).
- **Assignments** (the scroll at the top): three requests from the Valley Gazette. "Find one" puts you on the right train.
- **Visitors:** a picture of three stars or more brings people to the nearest station, and over time the station and the town around it grow.
- **Relax mode** (the film strip at the top): the view drifts from train to train by itself. Touch anywhere to take over.
- **Life:** day and night, lamps and lit windows, rain, snow, petals and leaves, birds, butterflies, ducks and fireflies, four real-calendar festivals, and music and sounds made in the browser.
- For a preview, add `?season=summer`, `?hour=19` or `?weather=rain` to the URL.

## Development
```
npm install
npm run dev      # local server
npm run build    # static site in dist/
npm run survey   # plan the railway again (writes src/data/railway.json)
```
The railway is planned offline by `scripts/survey.js`, which looks for the
prettiest way between towns. Run it again after any change to how the world is
generated, or the track and the land won't match.

Pushes to `main` deploy to GitHub Pages through `.github/workflows/deploy.yml`.
