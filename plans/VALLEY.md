# The Valley

*Finished, and kept as a record. All plans: [README.md](README.md).*

*This is how the game began: you followed a train and could not walk. That changed
with [PHOTOGRAPHER.md](PHOTOGRAPHER.md). The look and the promises about people,
timers and money still hold everywhere.*

A cozy game about riding through an alpine valley with a camera. You follow a
train as it circles a lake, past tea gardens, hillside homes and snowy
mountains. There is nothing to steer and nowhere to walk: you look around,
frame the picture, and keep it in an album.

**Promises that hold for every story**

- Hand-drawn animation look: soft pencil lines, clear colour, no blur filter.
- No people. Animals, homes and trains give the valley its life.
- No timers to beat, no failing, no money.
- Drag to look, pinch to come closer, tap to take the picture. That is all.
- All art is made in code, so there is nothing to download but the page.

**How each story is finished**

One story is one pull request. Before it merges: the site builds, `npm run
check` passes (a real browser rides the line and measures the criteria that
can be measured), and screenshots have been looked at. Merging to `main` puts
it on the live site. Until story 13 the valley lives at `/valley/` and the
pixel game stays on the front page.

---

## 1. Meadow and plan
*As a player, I want grass that looks alive, so that simply standing in the
meadow feels good.*

- [x] Every blade near the camera is its own curved shape, moved by gusts that
      travel across the meadow.
- [x] The hand-drawn look is in the repository and builds with `npm run studio`.
- [x] This plan is in the repository.

## 2. A valley to ride through
*As a player, I want a valley with a lake, a river, streams and snowy
mountains, so that every part of the journey has a view.*

- [x] One continuous valley, 300 x 250 steps, ringed on all sides by
      snow-capped mountains.
- [x] A lake, a high tarn, a river, two streams and a waterfall. Water always
      runs downhill.
- [x] The dense grass is around the camera for the whole journey, with no pause
      to load.
- [x] The camera travels the whole line without ever dipping under the ground
      or the water.

## 3. Follow the train
*As a player, I want the camera to follow a train through the valley, so that I
only have to enjoy the ride and take pictures.*

- [x] The line circles the valley: over a viaduct, past the lake and through a
      tunnel.
- [x] The camera follows by itself. I can drag to swing round the train and
      pinch to come closer.
- [x] At least four ways to follow: alongside, from the front, from above, and
      waiting by the line as the train comes past.
- [x] At least three trains: a passenger express, a local, and a goods train
      with visible loads. I can hop from one to another.
- [x] Trains never overlap, and every wheel stays on the rails.

## 4. Trees
*As a player, I want many kinds of tree, so that every part of the valley has
its own character.*

- [x] At least ten kinds you can tell apart by shape, not only colour.
- [x] They grow where they belong: willows by water, firs and larches high up,
      fruit trees near homes, birches at the wood's edge.
- [x] No tree stands in water, on the railway, on a path or inside a home.
- [x] Leaves and branches move with the same wind as the grass.

## 5. Wild flowers
*As a player, I want a rich mix of wild flowers, so that close-up pictures are
as lovely as wide ones.*

- [x] At least twelve kinds, each with its own flower shape.
- [x] They grow in drifts by habitat: waterside, meadow, woodland, high slopes.
- [x] Flowers are found in every open part of the valley, all along the line.
- [x] None grow in water or on the railway or paths.

## 6. Homes on the hillside
*As a player, I want beautiful cozy homes on the hillside, so that the valley
feels lived in and warm.*

- [x] At least six designs, among them a flower-balcony chalet, a thatched
      cottage, a timbered house, a water mill, a farm with a barn and a chapel.
- [x] At least 25 buildings, most of them on the slopes, joined by paths.
- [x] Every home stands level on the ground, with no floating corners.
- [x] Gardens, fences, smoke from chimneys, and windows that glow after dark.

## 7. Tea gardens
*As a player, I want terraced tea gardens, so that there is a calm green place
unlike anywhere else in the valley.*

- [x] Curved terraces of clipped tea hedges that follow the hillside.
- [x] A tea house with a veranda, lanterns, a table and a steaming teapot.
- [x] They can be seen well from the train.

## 8. Boats and water
*As a player, I want boats on living water, so that the lake is worth sitting
beside.*

- [x] Sailing boats and a small steamer cross the lake without touching land.
- [x] Rowing boats rock at a wooden jetty.
- [x] The lake reflects the mountains and the colours of the sky.
- [x] Foam at the waterfall, ripples at the shore, movement in the streams.

## 9. Sunrise to starlight
*As a player, I want real sunrises and sunsets, so that waiting for the light
becomes part of the game.*

- [x] The day moves smoothly through dawn, sunrise, day, sunset, dusk and night,
      with no jumps in light or colour.
- [x] Sunrise and sunset look different from each other, and light the snow.
- [x] Mist lies in the valley at dawn. Stars and a moon come out at night.
- [x] I can let time pass, hold it still, or go straight to a moment.

## 10. An ecosystem of animals
*As a player, I want small animals living all over the valley, so that I spot
them by surprise.*

- [x] At least twelve kinds, in places that suit them: swans on the lake, deer
      at the wood's edge, sheep in the meadow.
- [x] They react: grazers look up at trains, birds take off, and rabbits
      hop away.
- [x] None walk on water that cannot swim, and none stand inside things.

## 11. Camera and album
*As a player, I want to take breathtaking pictures and keep them, so that I can
come back to them.*

- [x] Zoom, height, tilt, soft background focus, and a choice of frame shapes.
- [x] Pictures are drawn sharper than the screen, at least 2400 pixels on the
      long side.
- [x] They are kept in an album on the device and are still there after closing
      the page. I can save, share or delete each one.
- [x] Each picture remembers its place, its time of day and what was in it.

## 12. The valley journal
*As a player, I want gentle ideas for what to look for, so that I always have a
reason to go round once more.*

- [x] A journal that fills in as I photograph flowers, trees, animals, homes,
      trains and moments of light.
- [x] At least twelve special moments, such as a train on the viaduct at sunset.
- [x] Small letters ask for a picture, in words, and thank me for it.
- [x] Nothing is ever lost or failed.

## 13. Opening day
*As a player, I want to open the page and be there, so that it feels like a
finished game.*

- [x] An opening view of the valley, then straight into the game.
- [x] Wind, water, birdsong, crickets and train whistles that follow where I am
      and the hour. Sound can be switched off.
- [x] The valley is the front page. (The older pixel game has since been removed.)
- [x] Quality adapts to the device by itself.
- [x] A full play-through in a real browser at iPad and phone size, with no
      errors.
