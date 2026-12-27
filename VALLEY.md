# The Valley

A cozy game about walking through an alpine valley with a camera. You wander
between a lake, tea gardens and hillside homes, wait for the light and the
trains, and keep the pictures in an album.

**Promises that hold for every story**

- Hand-drawn animation look: soft pencil lines, clear colour, no blur filter.
- No people. Animals, homes and trains give the valley its life.
- No timers to beat, no failing, no money.
- Works with one or two thumbs on an iPad, and with mouse and keys.
- All art is made in code, so there is nothing to download but the page.

**How each story is finished**

One story is one pull request. Before it merges: the site builds, `npm run
check` passes (a real browser visits the valley and measures the criteria that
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

## 2. A valley to walk through
*As a player, I want to walk anywhere in a valley with a lake, a river, streams
and snowy mountains, so that I can find my own favourite places.*

- [ ] One continuous valley at least 240 × 200 steps, ringed on all sides by
      snow-capped mountains.
- [ ] A lake, a river that flows into it, at least two streams and a waterfall.
      Water always runs downhill.
- [ ] I can walk by touch and by keys. I cannot walk into deep water or up a
      cliff, and I never fall through the ground.
- [ ] The dense grass is around me wherever I go, with no pause to load.
- [ ] At least six named places I can travel to in one tap.

## 3. Trees
*As a player, I want many kinds of tree, so that every part of the valley has
its own character.*

- [ ] At least ten kinds you can tell apart by shape, not only colour.
- [ ] They grow where they belong: willows by water, firs and larches high up,
      fruit trees near homes, birches at the wood's edge.
- [ ] No tree stands in water, on the railway, on a path or inside a home.
- [ ] Leaves and branches move with the same wind as the grass.

## 4. Wild flowers
*As a player, I want a rich mix of wild flowers, so that close-up pictures are
as lovely as wide ones.*

- [ ] At least twelve kinds, each with its own flower shape.
- [ ] They grow in drifts by habitat: waterside, meadow, woodland, high slopes.
- [ ] Flowers are found in every open part of the valley, not just at viewpoints.
- [ ] None grow in water or on the railway or paths.

## 5. Homes on the hillside
*As a player, I want beautiful cozy homes on the hillside, so that the valley
feels lived in and warm.*

- [ ] At least six designs, among them a flower-balcony chalet, a thatched
      cottage, a timbered house, a water mill, a farm with a barn and a chapel.
- [ ] At least 25 buildings, most of them on the slopes, joined by paths.
- [ ] Every home stands level on the ground, with no floating corners.
- [ ] Gardens, fences, smoke from chimneys, and windows that glow after dark.

## 6. Tea gardens
*As a player, I want terraced tea gardens, so that there is a calm green place
unlike anywhere else in the valley.*

- [ ] Curved terraces of clipped tea hedges that follow the hillside.
- [ ] A tea house with a veranda, lanterns, a table and a steaming teapot.
- [ ] I can walk between the rows.

## 7. Boats and water
*As a player, I want boats on living water, so that the lake is worth sitting
beside.*

- [ ] Sailing boats and a small steamer cross the lake without touching land.
- [ ] Rowing boats rock at a jetty that I can walk on.
- [ ] The lake reflects the mountains and the colours of the sky.
- [ ] Foam at the waterfall, ripples at the shore, movement in the streams.

## 8. Sunrise to starlight
*As a player, I want real sunrises and sunsets, so that waiting for the light
becomes part of the game.*

- [ ] The day moves smoothly through dawn, sunrise, day, sunset, dusk and night,
      with no jumps in light or colour.
- [ ] Sunrise and sunset look different from each other, and light the snow.
- [ ] Mist lies in the valley at dawn. Stars and a moon come out at night.
- [ ] I can let time pass, hold it still, or go straight to a moment.

## 9. Trains
*As a player, I want different trains passing through, so that there is always
something to wait for.*

- [ ] The line circles the valley: over a viaduct, along the lake and through a
      tunnel.
- [ ] At least three trains: a passenger express, a local, and a goods train
      with visible loads.
- [ ] Trains never overlap, and every wheel stays on the rails.
- [ ] I can see how long until the next train reaches me.

## 10. An ecosystem of animals
*As a player, I want small animals living all over the valley, so that I meet
them by surprise.*

- [ ] At least twelve kinds, in places that suit them: swans on the lake, deer
      at the wood's edge, sheep in the meadow.
- [ ] They react: grazers look up at trains, birds take off, and shy animals
      move away if I come too close.
- [ ] None walk on water that cannot swim, and none stand inside things.

## 11. Camera and album
*As a player, I want to take breathtaking pictures and keep them, so that I can
come back to them.*

- [ ] Zoom, crouch, tilt, soft background focus, and a choice of frame shapes.
- [ ] Pictures are drawn sharper than the screen, at least 2400 pixels on the
      long side.
- [ ] They are kept in an album on the device and are still there after closing
      the page. I can save, share or delete each one.
- [ ] Each picture remembers its place, its time of day and what was in it.

## 12. The valley journal
*As a player, I want gentle ideas for what to look for, so that I always have a
reason to go for one more walk.*

- [ ] A journal that fills in as I photograph flowers, trees, animals, homes,
      trains and moments of light.
- [ ] At least twelve special moments, such as a train on the viaduct at sunset.
- [ ] Small letters ask for a picture, in words, and thank me for it.
- [ ] Nothing is ever lost or failed.

## 13. Opening day
*As a player, I want to open the page and be there, so that it feels like a
finished game.*

- [ ] An opening view of the valley, then straight into the game.
- [ ] Wind, water, birdsong, crickets and train whistles that follow where I am
      and the hour. Sound can be switched off.
- [ ] The valley is the front page. The pixel game is still reachable.
- [ ] Quality adapts to the device by itself.
- [ ] A full play-through in a real browser at iPad and phone size, with no
      errors.
