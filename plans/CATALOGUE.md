# The catalogue: everything we draw, one thing at a time

*Built. It is for us, not for players: the game shows no way to it. All plans: [README.md](README.md). See it at
[the catalogue page](https://anirudh-janga.github.io/pocketful-of-light/catalogue.html), or `/catalogue.html` while running the game yourself.*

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
- The address in the browser names what you see, for example `#cow/0/night/winter/graze`. Copy it to say exactly which one you mean.

| Key | What it does |
|---|---|
| Arrows | Turn it; with Shift, move it |
| + and - | Closer, further |
| 1 2 3 4 | Morning, day, evening, night |
| B | The next thing it can do |
| P | Pause or play |
| R | Back to the first view |
| [ and ] | The one before, the next one |
| Y | The next season |
| D | Hold the detail at the next level, or let it go by size again |
| L | Show or hide the list on a small screen |

## What is in it

- **Everything on the island**, in groups by what it is, and then by where it belongs. Under its name it says how far it has come:
  - *In the open world:* drawn in detail, and let in.
  - *Drawn in detail, and not let in yet.* **Detail** holds these two at one of four levels, so you can see what each adds.
  - *A sketch:* a simpler drawing, waiting for its turn. Type `sketch` in the search box to see only these.
- **Land:** grass, lane, shore, streams, glacier, slopes and peaks, cut from the real map with nothing on it.
- **Light, sky and seasons:** sun, moon, stars, clouds, mist, shadows and lamplight, each alone, and a year going by.
- **Oddities, and what stops them:** one page for each thing that has looked wrong. The list, with causes and files, is `src/catalogue/oddities.ts`.

## Adding something

Put a new thing in `src/things/index.ts` and it is here at once. List it below: `npm test` asks for it. If it takes the place of a sketch, name the two in
`DONE` in `src/catalogue/sketches.ts`: it is then listed once, old links lead to the new one, and the sketch can be deleted from `legacy/` when the owner likes the new one better. Anything else, such as an
effect or a piece of land, gets an entry in `lands.ts`, `skies.ts` or `workings.ts` in `src/catalogue/`.

## The list

**201 things, in 16 groups:** 13 are in the world, 6 are drawn in detail and not let in yet, and 182 are sketches.

### Trains (31)

| Thing | Where | What it does | Looks | How far | Id |
|---|---|---|---|---|---|
| Lakeside Express | Whole trains | Run, Creep into the station, Stand at the platform | 1 | Sketch | `train-express` |
| Meadow Local | Whole trains | Run, Creep into the station, Stand at the platform | 1 | Sketch | `train-local` |
| Mountain Goods | Whole trains | Run, Creep into the station, Stand at the platform | 1 | Sketch | `train-goods` |
| Tea Garden Railcar | Whole trains | Run, Creep into the station, Stand at the platform | 1 | Sketch | `train-railcar` |
| Moonlight Sleeper | Whole trains | Run, Creep into the station, Stand at the platform | 1 | Sketch | `train-sleeper` |
| Green tank engine | Firnmere railway | Run, Stand at the station | 1 | In the world | `engine` |
| Balcony carriage | Firnmere railway | Run, Stand at the station | 2 | In the world | `coach` |
| Engine | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-express` |
| Tender | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-expressTender` |
| Coach | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-expressCoach` |
| Dining car | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-expressDining` |
| Observation car | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-expressTail` |
| Engine | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-local` |
| Luggage van | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-localLuggage` |
| Carriage | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-localCarriage` |
| Milk wagon | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-localMilk` |
| Engine | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-goods` |
| Tender | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-goodsTender` |
| Log wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-goodsLogs` |
| Barrel wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-goodsBarrels` |
| Boat wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-goodsBoat` |
| Hay wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-goodsHay` |
| Stone wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-goodsStone` |
| Guard's van | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-goodsVan` |
| Front car | Tea Garden Railcar | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-arrow` |
| Back car | Tea Garden Railcar | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-arrowTrailer` |
| Engine | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-sleeper` |
| Tender | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-sleeperTender` |
| Sleeping car | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-sleeperCar` |
| Saloon | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-sleeperSaloon` |
| Last car | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | Sketch | `car-sleeperLast` |

### Inside the trains (5)

| Thing | Where | What it does | Looks | How far | Id |
|---|---|---|---|---|---|
| Dining saloon | Lakeside Express | Out in the open, Through a tunnel | 1 | Sketch | `room-express` |
| Blue compartment | Meadow Local | Out in the open, Through a tunnel | 1 | Sketch | `room-local` |
| Guard's van | Mountain Goods | Out in the open, Through a tunnel | 1 | Sketch | `room-goods` |
| Front saloon | Tea Garden Railcar | Out in the open, Through a tunnel | 1 | Sketch | `room-railcar` |
| Sleeping compartment | Moonlight Sleeper | Out in the open, Through a tunnel | 1 | Sketch | `room-sleeper` |

### Railway (9)

| Thing | What it does | Looks | How far | Id |
|---|---|---|---|---|
| Track |  | 1 | In the world | `track` |
| Stone railway bridge |  | 6 | In the world | `bridge` |
| Platform |  | 1 | In the world | `platform` |
| Station house |  | 1 | In the world | `station` |
| Track on a gravel bank |  | 1 | Sketch | `track-bank` |
| One arch of a bridge |  | 7 | Sketch | `arch` |
| Tunnel mouth |  | 1 | Sketch | `tunnel-mouth` |
| Inside the tunnel |  | 1 | Sketch | `tunnel` |
| Platforms of seven places |  | 7 | Sketch | `platforms` |

### Landmarks (20)

| Thing | Where | What it does | Looks | How far | Id |
|---|---|---|---|---|---|
| Viaduct | Edelbrook |  | 1 | Sketch | `piece-edelbrook-viaduct` |
| Water mill with its wheel turning | Edelbrook |  | 1 | Sketch | `piece-edelbrook-watermill` |
| Tea house | Edelbrook |  | 4 | Sketch | `landmark-edelbrook-teahouse` |
| Chapel | Edelbrook |  | 4 | Sketch | `landmark-edelbrook-chapel` |
| Lighthouse with its lamp turning | Port Marigold |  | 1 | Sketch | `piece-marigold-light` |
| Tiled-dome church | Port Marigold |  | 4 | Sketch | `landmark-marigold-church` |
| Fish market | Port Marigold |  | 4 | Sketch | `landmark-marigold-market` |
| Marigold Central | Port Marigold |  | 4 | Sketch | `landmark-marigold-station` |
| Windmill with its sails turning | Windmere |  | 4 | Sketch | `piece-windmere-turning` |
| Drawbridge | Windmere |  | 1 | Sketch | `piece-windmere-drawbridge` |
| Cheese weigh house | Windmere |  | 4 | Sketch | `landmark-windmere-weighhouse` |
| Great wheel | Coppermill |  | 1 | Sketch | `piece-coppermill-greatwheel` |
| Copper dome station | Coppermill |  | 4 | Sketch | `landmark-coppermill-station` |
| Ice cave | Snowbell |  | 4 | Sketch | `landmark-snowbell-icecave` |
| Stave church | Snowbell |  | 4 | Sketch | `landmark-snowbell-stave` |
| The Whistling Arch | Saltwhistle |  | 4 | Sketch | `landmark-saltwhistle-arch` |
| Sea stack | Saltwhistle |  | 4 | Sketch | `landmark-saltwhistle-stack` |
| Pier station | Saltwhistle |  | 4 | Sketch | `landmark-saltwhistle-station` |
| Dovecote | Lavender End |  | 4 | Sketch | `landmark-lavender-dovecote` |
| Bell chapel | Lavender End |  | 4 | Sketch | `landmark-lavender-chapel` |

### Homes and buildings (44)

| Thing | Where | What it does | Looks | How far | Id |
|---|---|---|---|---|---|
| Lake chapel | Firnmere |  | 1 | Drawn, not let in | `chapel` |
| Farmhouse | Firnmere |  | 4 | In the world | `farmhouse` |
| Flower-balcony chalet | Edelbrook |  | 4 | Sketch | `home-edelbrook-chalet` |
| Thatched cottage | Edelbrook |  | 4 | Sketch | `home-edelbrook-cottage` |
| Timbered house | Edelbrook |  | 4 | Sketch | `home-edelbrook-timber` |
| Water mill | Edelbrook |  | 4 | Sketch | `home-edelbrook-mill` |
| Stone farmhouse | Edelbrook |  | 4 | Sketch | `home-edelbrook-farm` |
| Hay barn | Edelbrook |  | 4 | Sketch | `home-edelbrook-barn` |
| Shepherd hut | Edelbrook |  | 4 | Sketch | `home-edelbrook-hut` |
| Village station | Edelbrook |  | 4 | Sketch | `home-edelbrook-station` |
| Tall harbour house | Port Marigold |  | 4 | Sketch | `home-marigold-tall` |
| Arcade house | Port Marigold |  | 4 | Sketch | `home-marigold-arcade` |
| Customs house | Port Marigold |  | 4 | Sketch | `home-marigold-customs` |
| Boathouse | Port Marigold |  | 4 | Sketch | `home-marigold-boathouse` |
| Striped lighthouse | Port Marigold |  | 4 | Sketch | `home-marigold-lighthouse` |
| Step-gabled house | Windmere |  | 4 | Sketch | `home-windmere-steps` |
| Bell-gabled house | Windmere |  | 4 | Sketch | `home-windmere-bell` |
| Thatched farm | Windmere |  | 4 | Sketch | `home-windmere-farm` |
| Glasshouse | Windmere |  | 4 | Sketch | `home-windmere-glasshouse` |
| Windmill | Windmere |  | 4 | Sketch | `home-windmere-windmill` |
| Canal-side station | Windmere |  | 4 | Sketch | `home-windmere-station` |
| Copper-roofed house | Coppermill |  | 4 | Sketch | `home-coppermill-mill_house` |
| Copper works | Coppermill |  | 4 | Sketch | `home-coppermill-works` |
| Sawmill | Coppermill |  | 4 | Sketch | `home-coppermill-sawmill` |
| Woodcutter cottage | Coppermill |  | 4 | Sketch | `home-coppermill-cottage` |
| Coppersmith | Coppermill |  | 4 | Sketch | `home-coppermill-coppersmith` |
| Wheel house | Coppermill |  | 4 | Sketch | `home-coppermill-wheelhouse` |
| Log cabin | Snowbell |  | 4 | Sketch | `home-snowbell-cabin` |
| Snowbell inn | Snowbell |  | 4 | Sketch | `home-snowbell-lodge` |
| Bakehouse | Snowbell |  | 4 | Sketch | `home-snowbell-bakery` |
| Sled barn | Snowbell |  | 4 | Sketch | `home-snowbell-sledbarn` |
| Snow shed station | Snowbell |  | 4 | Sketch | `home-snowbell-station` |
| Hut on stilts | Saltwhistle |  | 4 | Sketch | `home-saltwhistle-stilt` |
| Net shed | Saltwhistle |  | 4 | Sketch | `home-saltwhistle-netshed` |
| Boat house | Saltwhistle |  | 4 | Sketch | `home-saltwhistle-upturned` |
| Beach huts | Saltwhistle |  | 4 | Sketch | `home-saltwhistle-beachhuts` |
| Bandstand | Saltwhistle |  | 4 | Sketch | `home-saltwhistle-bandstand` |
| Ice cream parlour | Saltwhistle |  | 4 | Sketch | `home-saltwhistle-parlour` |
| Vine-covered farm | Lavender End |  | 4 | Sketch | `home-lavender-mas` |
| Hill village house | Lavender End |  | 4 | Sketch | `home-lavender-village` |
| Lavender still | Lavender End |  | 4 | Sketch | `home-lavender-stillhouse` |
| Dry-stone hut | Lavender End |  | 4 | Sketch | `home-lavender-borie` |
| Wisteria halt | Lavender End |  | 4 | Sketch | `home-lavender-station` |
| Blue shop | Lavender End |  | 4 | Sketch | `home-lavender-shop` |

### Round the houses (7)

| Thing | What it does | Looks | How far | Id |
|---|---|---|---|---|
| Wooden footbridge |  | 2 | In the world | `footbridge` |
| Lane lantern |  | 1 | In the world | `lamp` |
| Garden fence |  | 1 | Sketch | `fence` |
| Washing line |  | 1 | Sketch | `washing` |
| Beehives |  | 1 | Sketch | `beehives` |
| Well |  | 1 | Sketch | `well` |
| Woodpile |  | 1 | Sketch | `woodpile` |

### Boats (4)

| Thing | Where | What it does | Looks | How far | Id |
|---|---|---|---|---|---|
| Paddle steamer | All over the island | Steam along, Lie still | 1 | Sketch | `boat-steamer` |
| Sailing boat | All over the island |  | 8 | Sketch | `boat-sail` |
| Rowing boat | All over the island | Row, Rest its oars | 4 | Sketch | `boat-row` |
| Fishing boat | Port Marigold |  | 2 | Sketch | `boat-fisher` |

### By the water (11)

| Thing | Where | What it does | Looks | How far | Id |
|---|---|---|---|---|---|
| Jetty | All over the island |  | 1 | Sketch | `jetty` |
| Water lilies | All over the island |  | 3 | Sketch | `lilies` |
| Harbour wall | Port Marigold |  | 1 | Sketch | `piece-marigold-mole` |
| Quay | Port Marigold |  | 1 | Sketch | `piece-marigold-quay` |
| Houseboat | Windmere |  | 5 | Sketch | `piece-windmere-houseboat` |
| Canal side | Windmere |  | 1 | Sketch | `piece-windmere-canalside` |
| Beavers' lodge | Coppermill |  | 1 | Sketch | `piece-coppermill-lodge` |
| Beavers' dam | Coppermill |  | 1 | Sketch | `piece-coppermill-dam` |
| Starfish | Saltwhistle |  | 3 | Sketch | `piece-saltwhistle-starfish` |
| Shell | Saltwhistle |  | 3 | Sketch | `piece-saltwhistle-shell` |
| Driftwood | Saltwhistle |  | 1 | Sketch | `piece-saltwhistle-driftwood` |

### Animals (23)

| Thing | Where | What it does | Looks | How far | Id |
|---|---|---|---|---|---|
| Alpine cow | All over the island | A day in the meadow, Walk, Graze, Chew and look about, Notice you | 2 | In the world | `cow` |
| Fox | All over the island | Out and about, Trot, Sit, Look about, Notice you | 1 | Drawn, not let in | `fox` |
| Mallard | All over the island | Paddle and dip | 2 | Drawn, not let in | `duck` |
| Sheep | All over the island | A bit of everything, Graze, Look about, Notice a train, Skip | 4 | Sketch | `animal-sheep` |
| Goat | All over the island | A bit of everything, Graze, Look about, Notice a train | 4 | Sketch | `animal-goat` |
| Deer | All over the island | A bit of everything, Graze, Look about, Notice a train | 4 | Sketch | `animal-deer` |
| Rabbit | All over the island | A bit of everything, Hop about, Sit and look, Run from a train | 3 | Sketch | `animal-rabbit` |
| Hedgehog | All over the island | A bit of everything, Walk, Tuck its nose in | 4 | Sketch | `animal-hedgehog` |
| Squirrel | All over the island | A bit of everything, Dash, Sit and look, Notice a train | 2 | Sketch | `animal-squirrel` |
| Marmot | All over the island | A bit of everything, Stand up, Lie low, Notice a train | 4 | Sketch | `animal-marmot` |
| Hen and chicks | All over the island | A bit of everything, Look about, Peck | 4 | Sketch | `animal-hen` |
| Cat | All over the island | A bit of everything, Look about, Notice a train | 2 | Sketch | `animal-cat` |
| Swan | All over the island | A bit of everything, Swim, Dip its head under | 4 | Sketch | `animal-swan` |
| Songbird | All over the island | Peck, Fly up and circle | 3 | Sketch | `animal-bird` |
| Eagle | All over the island | A bit of everything, Soar, Beat its wings | 1 | Sketch | `animal-eagle` |
| Dolphins | Port Marigold | A bit of everything, Swim, Leap | 4 | Sketch | `animal-dolphin` |
| Storks | Windmere | A bit of everything, Look for frogs, Look about, Notice a train | 3 | Sketch | `animal-stork` |
| Beavers | Coppermill | A bit of everything, Nibble, Look about, Notice a train | 4 | Sketch | `animal-beaver` |
| Reindeer | Snowbell | A bit of everything, Graze, Look about, Notice a train | 4 | Sketch | `animal-reindeer` |
| Snow bears | Snowbell | A bit of everything, Graze, Look about, Notice a train | 4 | Sketch | `animal-snowbear` |
| Seals | Saltwhistle | A bit of everything, Lift its nose, Look about, Notice a train | 4 | Sketch | `animal-seal` |
| Puffins | Saltwhistle | A bit of everything, Bow its head, Look about, Notice a train | 3 | Sketch | `animal-puffin` |
| Donkeys | Lavender End | A bit of everything, Graze, Look about, Notice a train | 4 | Sketch | `animal-donkey` |

### Butterflies, bees and fireflies (3)

| Thing | What it does | Looks | How far | Id |
|---|---|---|---|---|
| Butterfly |  | 5 | Sketch | `butterfly` |
| Bees |  | 1 | Sketch | `bees` |
| Fireflies |  | 1 | Sketch | `fireflies` |

### Trees and bushes (17)

| Thing | What it does | Looks | How far | Id |
|---|---|---|---|---|
| Mountain maple |  | 1 | In the world | `maple` |
| Birch |  | 1 | Drawn, not let in | `birch` |
| Larch |  | 1 | Drawn, not let in | `larch` |
| Spruce |  | 1 | In the world | `spruce` |
| Pine |  | 4 | Sketch | `tree-pine` |
| Oak |  | 4 | Sketch | `tree-oak` |
| Beech |  | 4 | Sketch | `tree-beech` |
| Willow |  | 4 | Sketch | `tree-willow` |
| Poplar |  | 4 | Sketch | `tree-poplar` |
| Rowan |  | 4 | Sketch | `tree-rowan` |
| Cherry in blossom |  | 4 | Sketch | `tree-cherry` |
| Apple tree |  | 4 | Sketch | `tree-apple` |
| Hazel bush |  | 4 | Sketch | `tree-hazel` |
| Tea bush |  | 4 | Sketch | `tree-tea` |
| Cypress |  | 4 | Sketch | `tree-cypress` |
| Palm |  | 4 | Sketch | `tree-palm` |
| Bamboo |  | 4 | Sketch | `tree-bamboo` |

### Flowers (19)

| Thing | What it does | Looks | How far | Id |
|---|---|---|---|---|
| Wild flowers |  | 5 | In the world | `flowers` |
| Oxeye daisy | In the breeze, Somebody walks through | 2 | Sketch | `flower-daisy` |
| Buttercup | In the breeze, Somebody walks through | 2 | Sketch | `flower-buttercup` |
| Poppy | In the breeze, Somebody walks through | 2 | Sketch | `flower-poppy` |
| Cornflower | In the breeze, Somebody walks through | 2 | Sketch | `flower-cornflower` |
| Red clover | In the breeze, Somebody walks through | 2 | Sketch | `flower-clover` |
| Cowslip | In the breeze, Somebody walks through | 2 | Sketch | `flower-cowslip` |
| Lupin | In the breeze, Somebody walks through | 2 | Sketch | `flower-lupin` |
| Foxglove | In the breeze, Somebody walks through | 2 | Sketch | `flower-foxglove` |
| Bluebell | In the breeze, Somebody walks through | 2 | Sketch | `flower-bluebell` |
| Gentian | In the breeze, Somebody walks through | 2 | Sketch | `flower-gentian` |
| Edelweiss | In the breeze, Somebody walks through | 2 | Sketch | `flower-edelweiss` |
| Alpenrose | In the breeze, Somebody walks through | 2 | Sketch | `flower-alpenrose` |
| Marsh marigold | In the breeze, Somebody walks through | 2 | Sketch | `flower-marigold` |
| Yellow flag iris | In the breeze, Somebody walks through | 2 | Sketch | `flower-iris` |
| Dandelion clock | In the breeze, Somebody walks through | 2 | Sketch | `flower-clock` |
| Garden tulip | In the breeze, Somebody walks through | 2 | Sketch | `flower-tulip` |
| Lavender | In the breeze, Somebody walks through | 2 | Sketch | `flower-lavender` |
| Sunflower | In the breeze, Somebody walks through | 2 | Sketch | `flower-sunflower` |

### Grass (2)

| Thing | What it does | Looks | How far | Id |
|---|---|---|---|---|
| Patch of grass | In the breeze, Somebody walks through | 6 | Sketch | `grass` |
| Meadow with wild flowers | In the breeze, Somebody walks through | 6 | Sketch | `meadow` |

### Land (1)

| Thing | What it does | Looks | How far | Id |
|---|---|---|---|---|
| Boulder |  | 1 | Drawn, not let in | `boulder` |

### Lights (1)

| Thing | What it does | Looks | How far | Id |
|---|---|---|---|---|
| String of lights |  | 3 | Sketch | `string-lights` |

### Smoke, steam and weather (4)

| Thing | Where | What it does | Looks | How far | Id |
|---|---|---|---|---|---|
| Chimney smoke | All over the island |  | 1 | Sketch | `chimney-smoke` |
| An engine's steam | All over the island |  | 1 | Sketch | `engine-steam` |
| Falling leaves | Coppermill |  | 1 | Sketch | `weather-coppermill` |
| Falling snow | Snowbell |  | 1 | Sketch | `weather-snowbell` |
