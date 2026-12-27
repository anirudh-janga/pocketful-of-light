# The catalogue: everything we draw, one thing at a time

*Built. All plans: [README.md](README.md). See it at
[the catalogue page](https://anirudh-janga.github.io/train-game/catalogue.html), or `/catalogue.html` while running the game yourself.*

The page shows each thing on its own, under the game's own light, pencil lines and wind, and moving as
it does in the game. It is where the owner looks closely and says what to improve, and where new things are
judged before they go out on the island.

## How to use it

- **Choose** from the list on the left, or type part of a name in the box above it.
- **Turn it** by dragging. **Move it aside** with the right button, Shift, or two fingers. **Come closer** with
  the wheel or a pinch.
- **See what it does.** Where a thing can do more than one thing, there is a button for each: a cow grazes, looks about or
  notices a train; a rabbit hops, sits or runs; an engine runs, creeps in or stands; grass moves in the breeze or parts for your
  feet. The first button shows it as in the game, a bit of everything. Animals are held over one spot so you can stay close.
- **Looks:** many things have several. Homes are drawn a little differently each time, so four of each are shown.
- **Morning, Day, Evening, Night** show the same thing in another light. **Pause** stops it moving.
- The address in the browser names what you see, for example `#animal-fox/0/night/watch`. Copy it to say exactly which one you mean.

| Key | What it does |
|---|---|
| Arrows | Turn it; with Shift, move it |
| + and - | Closer, further |
| 1 2 3 4 | Morning, day, evening, night |
| B | The next thing it can do |
| P | Pause or play |
| R | Back to the first view |
| [ and ] | The one before, the next one |
| L | Show or hide the list on a small screen |

## How it is made

- **One drawing for both.** The game and the catalogue call the same functions. Improve a thing once and it changes in both.
- **Separate pieces.** Track, arches, tunnel mouths, platforms, wells, jetties and the rest used to be drawn inside
  larger pieces of work. Each is now a function of its own, in `valley/src/lib/` (`railway.js`, `yard.js`, `shore.js`,
  `steam.js`) or beside the thing it belongs to (`craft.js` for boats, `blooms.js` for flowers, `lives.js` for how animals behave).
- **Each place names its landmarks** in `landmarks`, and anything only it has in `pieces`.
- The page itself is in `valley/src/catalogue/`: `entries.js` joins the groups, `stage.js` is the light and the camera, `page.js` the list and buttons.

## What an animal can do

`ACTS` and `CAN` in `valley/src/lives.js` name every behaviour and who has it. The game lets each animal do as it likes; the
catalogue asks for one at a time. A new behaviour goes there, and its button appears by itself.

## Adding something

1. Give it a drawing function of its own that is told where to stand and decides nothing else.
2. Buildings, animals, trees, flowers and trains join the catalogue by themselves. Give anything else an entry in the right file of `valley/src/catalogue/`.
3. Run `node valley/test/catalogue.mjs --write` to bring the list below up to date. `npm test` fails if something is missing.

## Not shown here

The land itself, mountains, lakes, sea, sky, clouds and ploughed fields. Pieces of land are to come: see "Next". The planned furniture of each carriage is in [CARRIAGES.md](CARRIAGES.md).

## What is done

- [x] Every train, engine and carriage on its own, with wheels, rods, bells and steam moving.
- [x] Every home, landmark, boat, animal, tree and flower on its own.
- [x] The merged pieces drawn separately, with the game looking exactly as before.
- [x] A patch of grass, and a meadow with flowers, for each place that has them.
- [x] A button for every behaviour, and a check that each one looks different from the others.
- [x] Turn, move aside, come closer, change the hour, pause; by mouse, keys and touch.
- [x] A test that nothing is left out, and one that opens every entry in a browser.

## Next

- [ ] The owner looks through it and says what to improve. What we found ourselves, and each remark, is in [DETAILS.md](DETAILS.md).

- [ ] **Pieces of land.** *I want to judge the ground as closely as a house.*
  - A small patch of each, as it is on the island: cliff, rocky slope, snowy peak, valley, meadow, stream and its bank, waterfall, lake shore, beach, path, ploughed field, railway cutting.
  - **How they join**, two at a time: meadow into forest, rock into snow, grass into sand, lane into yard, bank into water. The joins are where land most often looks false.
  - Made by the same rules as the map, with a seed that can be changed to see others.
  - *Checks:* every kind of ground the map can make is here; the same seed gives the same patch.

## Everything in it

<!-- the list: written by valley/test/catalogue.mjs --write -->

**191 things, in 16 groups.**

### Whole trains (5)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `train-express` |
| Meadow Local | Run, Creep into the station, Stand at the platform | 1 | `train-local` |
| Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `train-goods` |
| Tea Garden Railcar | Run, Creep into the station, Stand at the platform | 1 | `train-railcar` |
| Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `train-sleeper` |

### Engines and carriages (24)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Engine | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `car-express` |
| Tender | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `car-expressTender` |
| Coach | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `car-expressCoach` |
| Dining car | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `car-expressDining` |
| Observation car | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `car-expressTail` |
| Engine | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | `car-local` |
| Luggage van | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | `car-localLuggage` |
| Carriage | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | `car-localCarriage` |
| Milk wagon | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | `car-localMilk` |
| Engine | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `car-goods` |
| Tender | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `car-goodsTender` |
| Log wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `car-goodsLogs` |
| Barrel wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `car-goodsBarrels` |
| Boat wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `car-goodsBoat` |
| Hay wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `car-goodsHay` |
| Stone wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `car-goodsStone` |
| Guard's van | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `car-goodsVan` |
| Front car | Tea Garden Railcar | Run, Creep into the station, Stand at the platform | 1 | `car-arrow` |
| Back car | Tea Garden Railcar | Run, Creep into the station, Stand at the platform | 1 | `car-arrowTrailer` |
| Engine | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `car-sleeper` |
| Tender | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `car-sleeperTender` |
| Sleeping car | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `car-sleeperCar` |
| Saloon | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `car-sleeperSaloon` |
| Last car | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `car-sleeperLast` |

### Inside the trains (5)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Dining saloon | Lakeside Express | Out in the open, Through a tunnel | 1 | `room-express` |
| Blue compartment | Meadow Local | Out in the open, Through a tunnel | 1 | `room-local` |
| Guard's van | Mountain Goods | Out in the open, Through a tunnel | 1 | `room-goods` |
| Front saloon | Tea Garden Railcar | Out in the open, Through a tunnel | 1 | `room-railcar` |
| Sleeping compartment | Moonlight Sleeper | Out in the open, Through a tunnel | 1 | `room-sleeper` |

### Railway (6)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Track |  | 1 | `track` |
| Track on a gravel bank |  | 1 | `track-bank` |
| One arch of a bridge |  | 7 | `arch` |
| Tunnel mouth |  | 1 | `tunnel-mouth` |
| Inside the tunnel |  | 1 | `tunnel` |
| Station platform |  | 7 | `platform` |

### Landmarks (20)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Viaduct | Edelbrook |  | 1 | `piece-edelbrook-viaduct` |
| Water mill with its wheel turning | Edelbrook |  | 1 | `piece-edelbrook-watermill` |
| Tea house | Edelbrook |  | 4 | `landmark-edelbrook-teahouse` |
| Chapel | Edelbrook |  | 4 | `landmark-edelbrook-chapel` |
| Lighthouse with its lamp turning | Port Marigold |  | 1 | `piece-marigold-light` |
| Tiled-dome church | Port Marigold |  | 4 | `landmark-marigold-church` |
| Fish market | Port Marigold |  | 4 | `landmark-marigold-market` |
| Marigold Central | Port Marigold |  | 4 | `landmark-marigold-station` |
| Ice cave | Snowbell |  | 4 | `landmark-snowbell-icecave` |
| Stave church | Snowbell |  | 4 | `landmark-snowbell-stave` |
| Windmill with its sails turning | Windmere |  | 4 | `piece-windmere-turning` |
| Drawbridge | Windmere |  | 1 | `piece-windmere-drawbridge` |
| Cheese weigh house | Windmere |  | 4 | `landmark-windmere-weighhouse` |
| Dovecote | Lavender End |  | 4 | `landmark-lavender-dovecote` |
| Bell chapel | Lavender End |  | 4 | `landmark-lavender-chapel` |
| The Whistling Arch | Saltwhistle |  | 4 | `landmark-saltwhistle-arch` |
| Sea stack | Saltwhistle |  | 4 | `landmark-saltwhistle-stack` |
| Pier station | Saltwhistle |  | 4 | `landmark-saltwhistle-station` |
| Great wheel | Coppermill |  | 1 | `piece-coppermill-greatwheel` |
| Copper dome station | Coppermill |  | 4 | `landmark-coppermill-station` |

### Homes and buildings (42)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Flower-balcony chalet | Edelbrook |  | 4 | `home-edelbrook-chalet` |
| Thatched cottage | Edelbrook |  | 4 | `home-edelbrook-cottage` |
| Timbered house | Edelbrook |  | 4 | `home-edelbrook-timber` |
| Water mill | Edelbrook |  | 4 | `home-edelbrook-mill` |
| Stone farmhouse | Edelbrook |  | 4 | `home-edelbrook-farm` |
| Hay barn | Edelbrook |  | 4 | `home-edelbrook-barn` |
| Shepherd hut | Edelbrook |  | 4 | `home-edelbrook-hut` |
| Village station | Edelbrook |  | 4 | `home-edelbrook-station` |
| Tall harbour house | Port Marigold |  | 4 | `home-marigold-tall` |
| Arcade house | Port Marigold |  | 4 | `home-marigold-arcade` |
| Customs house | Port Marigold |  | 4 | `home-marigold-customs` |
| Boathouse | Port Marigold |  | 4 | `home-marigold-boathouse` |
| Striped lighthouse | Port Marigold |  | 4 | `home-marigold-lighthouse` |
| Log cabin | Snowbell |  | 4 | `home-snowbell-cabin` |
| Snowbell inn | Snowbell |  | 4 | `home-snowbell-lodge` |
| Bakehouse | Snowbell |  | 4 | `home-snowbell-bakery` |
| Sled barn | Snowbell |  | 4 | `home-snowbell-sledbarn` |
| Snow shed station | Snowbell |  | 4 | `home-snowbell-station` |
| Step-gabled house | Windmere |  | 4 | `home-windmere-steps` |
| Bell-gabled house | Windmere |  | 4 | `home-windmere-bell` |
| Thatched farm | Windmere |  | 4 | `home-windmere-farm` |
| Glasshouse | Windmere |  | 4 | `home-windmere-glasshouse` |
| Windmill | Windmere |  | 4 | `home-windmere-windmill` |
| Canal-side station | Windmere |  | 4 | `home-windmere-station` |
| Vine-covered farm | Lavender End |  | 4 | `home-lavender-mas` |
| Hill village house | Lavender End |  | 4 | `home-lavender-village` |
| Lavender still | Lavender End |  | 4 | `home-lavender-stillhouse` |
| Dry-stone hut | Lavender End |  | 4 | `home-lavender-borie` |
| Wisteria halt | Lavender End |  | 4 | `home-lavender-station` |
| Blue shop | Lavender End |  | 4 | `home-lavender-shop` |
| Hut on stilts | Saltwhistle |  | 4 | `home-saltwhistle-stilt` |
| Net shed | Saltwhistle |  | 4 | `home-saltwhistle-netshed` |
| Boat house | Saltwhistle |  | 4 | `home-saltwhistle-upturned` |
| Beach huts | Saltwhistle |  | 4 | `home-saltwhistle-beachhuts` |
| Bandstand | Saltwhistle |  | 4 | `home-saltwhistle-bandstand` |
| Ice cream parlour | Saltwhistle |  | 4 | `home-saltwhistle-parlour` |
| Copper-roofed house | Coppermill |  | 4 | `home-coppermill-mill_house` |
| Copper works | Coppermill |  | 4 | `home-coppermill-works` |
| Sawmill | Coppermill |  | 4 | `home-coppermill-sawmill` |
| Woodcutter cottage | Coppermill |  | 4 | `home-coppermill-cottage` |
| Coppersmith | Coppermill |  | 4 | `home-coppermill-coppersmith` |
| Wheel house | Coppermill |  | 4 | `home-coppermill-wheelhouse` |

### Round the houses (6)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Garden fence |  | 1 | `fence` |
| Washing line |  | 1 | `washing` |
| Beehives |  | 1 | `beehives` |
| Well |  | 1 | `well` |
| Woodpile |  | 1 | `woodpile` |
| Footbridge |  | 1 | `footbridge` |

### Boats (4)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Paddle steamer | Everywhere | Steam along, Lie still | 1 | `boat-steamer` |
| Sailing boat | Everywhere |  | 8 | `boat-sail` |
| Rowing boat | Everywhere | Row, Rest its oars | 4 | `boat-row` |
| Fishing boat | Port Marigold |  | 2 | `boat-fisher` |

### By the water (11)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Jetty | Everywhere |  | 1 | `jetty` |
| Water lilies | Everywhere |  | 3 | `lilies` |
| Harbour wall | Port Marigold |  | 1 | `piece-marigold-mole` |
| Quay | Port Marigold |  | 1 | `piece-marigold-quay` |
| Houseboat | Windmere |  | 5 | `piece-windmere-houseboat` |
| Canal side | Windmere |  | 1 | `piece-windmere-canalside` |
| Starfish | Saltwhistle |  | 3 | `piece-saltwhistle-starfish` |
| Shell | Saltwhistle |  | 3 | `piece-saltwhistle-shell` |
| Driftwood | Saltwhistle |  | 1 | `piece-saltwhistle-driftwood` |
| Beavers' lodge | Coppermill |  | 1 | `piece-coppermill-lodge` |
| Beavers' dam | Coppermill |  | 1 | `piece-coppermill-dam` |

### Animals (23)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Cow | All over the island | Graze, Look about, Notice a train | 4 | `animal-cow` |
| Sheep | All over the island | Graze, Look about, Notice a train, Skip | 4 | `animal-sheep` |
| Goat | All over the island | Graze, Look about, Notice a train | 4 | `animal-goat` |
| Deer | All over the island | Graze, Look about, Notice a train | 4 | `animal-deer` |
| Rabbit | All over the island | Hop about, Sit and look, Run from a train | 3 | `animal-rabbit` |
| Fox | All over the island | Walk, Notice a train | 2 | `animal-fox` |
| Hedgehog | All over the island | Walk, Tuck its nose in | 4 | `animal-hedgehog` |
| Squirrel | All over the island | Dash, Sit and look, Notice a train | 2 | `animal-squirrel` |
| Marmot | All over the island | Stand up, Lie low, Notice a train | 4 | `animal-marmot` |
| Hen and chicks | All over the island | Look about, Peck | 4 | `animal-hen` |
| Cat | All over the island | Look about, Notice a train | 2 | `animal-cat` |
| Ducks | All over the island | Swim, Dip its head under | 4 | `animal-duck` |
| Swan | All over the island | Swim, Dip its head under | 4 | `animal-swan` |
| Songbird | All over the island | Peck, Fly up and circle | 3 | `animal-bird` |
| Eagle | All over the island | Soar, Beat its wings | 1 | `animal-eagle` |
| Dolphins | Port Marigold | Swim, Leap | 4 | `animal-dolphin` |
| Reindeer | Snowbell | Graze, Look about, Notice a train | 4 | `animal-reindeer` |
| Snow bears | Snowbell | Graze, Look about, Notice a train | 4 | `animal-snowbear` |
| Storks | Windmere | Look for frogs, Look about, Notice a train | 3 | `animal-stork` |
| Donkeys | Lavender End | Graze, Look about, Notice a train | 4 | `animal-donkey` |
| Seals | Saltwhistle | Lift its nose, Look about, Notice a train | 4 | `animal-seal` |
| Puffins | Saltwhistle | Bow its head, Look about, Notice a train | 3 | `animal-puffin` |
| Beavers | Coppermill | Nibble, Look about, Notice a train | 4 | `animal-beaver` |

### Butterflies, bees and fireflies (3)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Butterfly |  | 5 | `butterfly` |
| Bees |  | 1 | `bees` |
| Fireflies |  | 1 | `fireflies` |

### Trees and bushes (17)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Spruce |  | 4 | `tree-spruce` |
| Larch |  | 4 | `tree-larch` |
| Pine |  | 4 | `tree-pine` |
| Birch |  | 4 | `tree-birch` |
| Oak |  | 4 | `tree-oak` |
| Beech |  | 4 | `tree-beech` |
| Willow |  | 4 | `tree-willow` |
| Poplar |  | 4 | `tree-poplar` |
| Maple |  | 4 | `tree-maple` |
| Rowan |  | 4 | `tree-rowan` |
| Cherry in blossom |  | 4 | `tree-cherry` |
| Apple tree |  | 4 | `tree-apple` |
| Hazel bush |  | 4 | `tree-hazel` |
| Tea bush |  | 4 | `tree-tea` |
| Cypress |  | 4 | `tree-cypress` |
| Palm |  | 4 | `tree-palm` |
| Bamboo |  | 4 | `tree-bamboo` |

### Flowers (18)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Oxeye daisy | In the breeze, Somebody walks through | 2 | `flower-daisy` |
| Buttercup | In the breeze, Somebody walks through | 2 | `flower-buttercup` |
| Poppy | In the breeze, Somebody walks through | 2 | `flower-poppy` |
| Cornflower | In the breeze, Somebody walks through | 2 | `flower-cornflower` |
| Red clover | In the breeze, Somebody walks through | 2 | `flower-clover` |
| Cowslip | In the breeze, Somebody walks through | 2 | `flower-cowslip` |
| Lupin | In the breeze, Somebody walks through | 2 | `flower-lupin` |
| Foxglove | In the breeze, Somebody walks through | 2 | `flower-foxglove` |
| Bluebell | In the breeze, Somebody walks through | 2 | `flower-bluebell` |
| Gentian | In the breeze, Somebody walks through | 2 | `flower-gentian` |
| Edelweiss | In the breeze, Somebody walks through | 2 | `flower-edelweiss` |
| Alpenrose | In the breeze, Somebody walks through | 2 | `flower-alpenrose` |
| Marsh marigold | In the breeze, Somebody walks through | 2 | `flower-marigold` |
| Yellow flag iris | In the breeze, Somebody walks through | 2 | `flower-iris` |
| Dandelion clock | In the breeze, Somebody walks through | 2 | `flower-clock` |
| Garden tulip | In the breeze, Somebody walks through | 2 | `flower-tulip` |
| Lavender | In the breeze, Somebody walks through | 2 | `flower-lavender` |
| Sunflower | In the breeze, Somebody walks through | 2 | `flower-sunflower` |

### Grass (2)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Patch of grass | In the breeze, Somebody walks through | 6 | `grass` |
| Meadow with wild flowers | In the breeze, Somebody walks through | 6 | `meadow` |

### Lights (1)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| String of lights |  | 3 | `string-lights` |

### Smoke, steam and weather (4)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Chimney smoke | Everywhere |  | 1 | `chimney-smoke` |
| An engine's steam | Everywhere |  | 1 | `engine-steam` |
| Falling snow | Snowbell |  | 1 | `weather-snowbell` |
| Falling leaves | Coppermill |  | 1 | `weather-coppermill` |

<!-- end of the list -->
