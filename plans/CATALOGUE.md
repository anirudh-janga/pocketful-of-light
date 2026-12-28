# The catalogue: everything we draw, one thing at a time

*Built. It is for us, not for players: the game shows no way to it. All plans: [README.md](README.md). See it at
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

- **Every new thing**, by itself, from `src/things/`. **Detail** holds it at one of four levels, so you can see what each adds.
- **Land:** grass, lane, shore, streams, glacier, slopes and peaks, cut from the real map with nothing on it.
- **Light, sky and seasons:** sun, moon, stars, clouds, mist, shadows and lamplight, each alone, and a year going by.
- **Oddities, and what stops them:** one page for each thing that has looked wrong. The list, with causes and files, is `src/catalogue/oddities.ts`.
- **First game:** all 191 drawings of the game before the rewrite, from `legacy/`. Their ids begin with `old-`; old links still work.

## Adding something

Put a new thing in `src/things/index.ts` and it is here at once. List it below: `npm test` asks for it. Anything else, such as an
effect or a piece of land, gets an entry in `lands.ts`, `skies.ts` or `workings.ts` in `src/catalogue/`.

## Made the new way

| Thing | Group | What it does | In the world | Id |
|---|---|---|---|---|
| Track | Railway |  | yes | `track` |
| Stone railway bridge | Railway |  | yes | `bridge` |
| Platform | Railway |  | yes | `platform` |
| Green tank engine | Trains | Run, Stand at the station | yes | `engine` |
| Balcony carriage | Trains | Run, Stand at the station | yes | `coach` |
| Station house | Railway |  | yes | `station` |
| Lake chapel | Homes |  | not yet | `chapel` |
| Wooden footbridge | Yards and lanes |  | yes | `footbridge` |
| Farmhouse | Homes |  | yes | `farmhouse` |
| Lane lantern | Yards and lanes |  | yes | `lamp` |
| Mountain maple | Trees |  | yes | `maple` |
| Birch | Trees |  | not yet | `birch` |
| Larch | Trees |  | not yet | `larch` |
| Spruce | Trees |  | yes | `spruce` |
| Boulder | Ground |  | not yet | `boulder` |
| Wild flowers | Flowers |  | yes | `flowers` |
| Alpine cow | Animals | A day in the meadow, Walk, Graze, Chew and look about, Notice you | yes | `cow` |
| Fox | Animals | Out and about, Trot, Sit, Look about, Notice you | not yet | `fox` |
| Mallard | Animals | Paddle and dip | not yet | `duck` |

## From the first game

**191 things, in 16 groups.**

### Whole trains (5)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `old-train-express` |
| Meadow Local | Run, Creep into the station, Stand at the platform | 1 | `old-train-local` |
| Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `old-train-goods` |
| Tea Garden Railcar | Run, Creep into the station, Stand at the platform | 1 | `old-train-railcar` |
| Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `old-train-sleeper` |

### Engines and carriages (24)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Engine | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `old-car-express` |
| Tender | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `old-car-expressTender` |
| Coach | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `old-car-expressCoach` |
| Dining car | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `old-car-expressDining` |
| Observation car | Lakeside Express | Run, Creep into the station, Stand at the platform | 1 | `old-car-expressTail` |
| Engine | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | `old-car-local` |
| Luggage van | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | `old-car-localLuggage` |
| Carriage | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | `old-car-localCarriage` |
| Milk wagon | Meadow Local | Run, Creep into the station, Stand at the platform | 1 | `old-car-localMilk` |
| Engine | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `old-car-goods` |
| Tender | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `old-car-goodsTender` |
| Log wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `old-car-goodsLogs` |
| Barrel wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `old-car-goodsBarrels` |
| Boat wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `old-car-goodsBoat` |
| Hay wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `old-car-goodsHay` |
| Stone wagon | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `old-car-goodsStone` |
| Guard's van | Mountain Goods | Run, Creep into the station, Stand at the platform | 1 | `old-car-goodsVan` |
| Front car | Tea Garden Railcar | Run, Creep into the station, Stand at the platform | 1 | `old-car-arrow` |
| Back car | Tea Garden Railcar | Run, Creep into the station, Stand at the platform | 1 | `old-car-arrowTrailer` |
| Engine | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `old-car-sleeper` |
| Tender | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `old-car-sleeperTender` |
| Sleeping car | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `old-car-sleeperCar` |
| Saloon | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `old-car-sleeperSaloon` |
| Last car | Moonlight Sleeper | Run, Creep into the station, Stand at the platform | 1 | `old-car-sleeperLast` |

### Inside the trains (5)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Dining saloon | Lakeside Express | Out in the open, Through a tunnel | 1 | `old-room-express` |
| Blue compartment | Meadow Local | Out in the open, Through a tunnel | 1 | `old-room-local` |
| Guard's van | Mountain Goods | Out in the open, Through a tunnel | 1 | `old-room-goods` |
| Front saloon | Tea Garden Railcar | Out in the open, Through a tunnel | 1 | `old-room-railcar` |
| Sleeping compartment | Moonlight Sleeper | Out in the open, Through a tunnel | 1 | `old-room-sleeper` |

### Railway (6)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Track |  | 1 | `old-track` |
| Track on a gravel bank |  | 1 | `old-track-bank` |
| One arch of a bridge |  | 7 | `old-arch` |
| Tunnel mouth |  | 1 | `old-tunnel-mouth` |
| Inside the tunnel |  | 1 | `old-tunnel` |
| Station platform |  | 7 | `old-platform` |

### Landmarks (20)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Viaduct | Edelbrook |  | 1 | `old-piece-edelbrook-viaduct` |
| Water mill with its wheel turning | Edelbrook |  | 1 | `old-piece-edelbrook-watermill` |
| Tea house | Edelbrook |  | 4 | `old-landmark-edelbrook-teahouse` |
| Chapel | Edelbrook |  | 4 | `old-landmark-edelbrook-chapel` |
| Lighthouse with its lamp turning | Port Marigold |  | 1 | `old-piece-marigold-light` |
| Tiled-dome church | Port Marigold |  | 4 | `old-landmark-marigold-church` |
| Fish market | Port Marigold |  | 4 | `old-landmark-marigold-market` |
| Marigold Central | Port Marigold |  | 4 | `old-landmark-marigold-station` |
| Ice cave | Snowbell |  | 4 | `old-landmark-snowbell-icecave` |
| Stave church | Snowbell |  | 4 | `old-landmark-snowbell-stave` |
| Windmill with its sails turning | Windmere |  | 4 | `old-piece-windmere-turning` |
| Drawbridge | Windmere |  | 1 | `old-piece-windmere-drawbridge` |
| Cheese weigh house | Windmere |  | 4 | `old-landmark-windmere-weighhouse` |
| Dovecote | Lavender End |  | 4 | `old-landmark-lavender-dovecote` |
| Bell chapel | Lavender End |  | 4 | `old-landmark-lavender-chapel` |
| The Whistling Arch | Saltwhistle |  | 4 | `old-landmark-saltwhistle-arch` |
| Sea stack | Saltwhistle |  | 4 | `old-landmark-saltwhistle-stack` |
| Pier station | Saltwhistle |  | 4 | `old-landmark-saltwhistle-station` |
| Great wheel | Coppermill |  | 1 | `old-piece-coppermill-greatwheel` |
| Copper dome station | Coppermill |  | 4 | `old-landmark-coppermill-station` |

### Homes and buildings (42)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Flower-balcony chalet | Edelbrook |  | 4 | `old-home-edelbrook-chalet` |
| Thatched cottage | Edelbrook |  | 4 | `old-home-edelbrook-cottage` |
| Timbered house | Edelbrook |  | 4 | `old-home-edelbrook-timber` |
| Water mill | Edelbrook |  | 4 | `old-home-edelbrook-mill` |
| Stone farmhouse | Edelbrook |  | 4 | `old-home-edelbrook-farm` |
| Hay barn | Edelbrook |  | 4 | `old-home-edelbrook-barn` |
| Shepherd hut | Edelbrook |  | 4 | `old-home-edelbrook-hut` |
| Village station | Edelbrook |  | 4 | `old-home-edelbrook-station` |
| Tall harbour house | Port Marigold |  | 4 | `old-home-marigold-tall` |
| Arcade house | Port Marigold |  | 4 | `old-home-marigold-arcade` |
| Customs house | Port Marigold |  | 4 | `old-home-marigold-customs` |
| Boathouse | Port Marigold |  | 4 | `old-home-marigold-boathouse` |
| Striped lighthouse | Port Marigold |  | 4 | `old-home-marigold-lighthouse` |
| Log cabin | Snowbell |  | 4 | `old-home-snowbell-cabin` |
| Snowbell inn | Snowbell |  | 4 | `old-home-snowbell-lodge` |
| Bakehouse | Snowbell |  | 4 | `old-home-snowbell-bakery` |
| Sled barn | Snowbell |  | 4 | `old-home-snowbell-sledbarn` |
| Snow shed station | Snowbell |  | 4 | `old-home-snowbell-station` |
| Step-gabled house | Windmere |  | 4 | `old-home-windmere-steps` |
| Bell-gabled house | Windmere |  | 4 | `old-home-windmere-bell` |
| Thatched farm | Windmere |  | 4 | `old-home-windmere-farm` |
| Glasshouse | Windmere |  | 4 | `old-home-windmere-glasshouse` |
| Windmill | Windmere |  | 4 | `old-home-windmere-windmill` |
| Canal-side station | Windmere |  | 4 | `old-home-windmere-station` |
| Vine-covered farm | Lavender End |  | 4 | `old-home-lavender-mas` |
| Hill village house | Lavender End |  | 4 | `old-home-lavender-village` |
| Lavender still | Lavender End |  | 4 | `old-home-lavender-stillhouse` |
| Dry-stone hut | Lavender End |  | 4 | `old-home-lavender-borie` |
| Wisteria halt | Lavender End |  | 4 | `old-home-lavender-station` |
| Blue shop | Lavender End |  | 4 | `old-home-lavender-shop` |
| Hut on stilts | Saltwhistle |  | 4 | `old-home-saltwhistle-stilt` |
| Net shed | Saltwhistle |  | 4 | `old-home-saltwhistle-netshed` |
| Boat house | Saltwhistle |  | 4 | `old-home-saltwhistle-upturned` |
| Beach huts | Saltwhistle |  | 4 | `old-home-saltwhistle-beachhuts` |
| Bandstand | Saltwhistle |  | 4 | `old-home-saltwhistle-bandstand` |
| Ice cream parlour | Saltwhistle |  | 4 | `old-home-saltwhistle-parlour` |
| Copper-roofed house | Coppermill |  | 4 | `old-home-coppermill-mill_house` |
| Copper works | Coppermill |  | 4 | `old-home-coppermill-works` |
| Sawmill | Coppermill |  | 4 | `old-home-coppermill-sawmill` |
| Woodcutter cottage | Coppermill |  | 4 | `old-home-coppermill-cottage` |
| Coppersmith | Coppermill |  | 4 | `old-home-coppermill-coppersmith` |
| Wheel house | Coppermill |  | 4 | `old-home-coppermill-wheelhouse` |

### Round the houses (6)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Garden fence |  | 1 | `old-fence` |
| Washing line |  | 1 | `old-washing` |
| Beehives |  | 1 | `old-beehives` |
| Well |  | 1 | `old-well` |
| Woodpile |  | 1 | `old-woodpile` |
| Footbridge |  | 1 | `old-footbridge` |

### Boats (4)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Paddle steamer | Everywhere | Steam along, Lie still | 1 | `old-boat-steamer` |
| Sailing boat | Everywhere |  | 8 | `old-boat-sail` |
| Rowing boat | Everywhere | Row, Rest its oars | 4 | `old-boat-row` |
| Fishing boat | Port Marigold |  | 2 | `old-boat-fisher` |

### By the water (11)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Jetty | Everywhere |  | 1 | `old-jetty` |
| Water lilies | Everywhere |  | 3 | `old-lilies` |
| Harbour wall | Port Marigold |  | 1 | `old-piece-marigold-mole` |
| Quay | Port Marigold |  | 1 | `old-piece-marigold-quay` |
| Houseboat | Windmere |  | 5 | `old-piece-windmere-houseboat` |
| Canal side | Windmere |  | 1 | `old-piece-windmere-canalside` |
| Starfish | Saltwhistle |  | 3 | `old-piece-saltwhistle-starfish` |
| Shell | Saltwhistle |  | 3 | `old-piece-saltwhistle-shell` |
| Driftwood | Saltwhistle |  | 1 | `old-piece-saltwhistle-driftwood` |
| Beavers' lodge | Coppermill |  | 1 | `old-piece-coppermill-lodge` |
| Beavers' dam | Coppermill |  | 1 | `old-piece-coppermill-dam` |

### Animals (23)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Cow | All over the island | Graze, Look about, Notice a train | 4 | `old-animal-cow` |
| Sheep | All over the island | Graze, Look about, Notice a train, Skip | 4 | `old-animal-sheep` |
| Goat | All over the island | Graze, Look about, Notice a train | 4 | `old-animal-goat` |
| Deer | All over the island | Graze, Look about, Notice a train | 4 | `old-animal-deer` |
| Rabbit | All over the island | Hop about, Sit and look, Run from a train | 3 | `old-animal-rabbit` |
| Fox | All over the island | Walk, Notice a train | 2 | `old-animal-fox` |
| Hedgehog | All over the island | Walk, Tuck its nose in | 4 | `old-animal-hedgehog` |
| Squirrel | All over the island | Dash, Sit and look, Notice a train | 2 | `old-animal-squirrel` |
| Marmot | All over the island | Stand up, Lie low, Notice a train | 4 | `old-animal-marmot` |
| Hen and chicks | All over the island | Look about, Peck | 4 | `old-animal-hen` |
| Cat | All over the island | Look about, Notice a train | 2 | `old-animal-cat` |
| Ducks | All over the island | Swim, Dip its head under | 4 | `old-animal-duck` |
| Swan | All over the island | Swim, Dip its head under | 4 | `old-animal-swan` |
| Songbird | All over the island | Peck, Fly up and circle | 3 | `old-animal-bird` |
| Eagle | All over the island | Soar, Beat its wings | 1 | `old-animal-eagle` |
| Dolphins | Port Marigold | Swim, Leap | 4 | `old-animal-dolphin` |
| Reindeer | Snowbell | Graze, Look about, Notice a train | 4 | `old-animal-reindeer` |
| Snow bears | Snowbell | Graze, Look about, Notice a train | 4 | `old-animal-snowbear` |
| Storks | Windmere | Look for frogs, Look about, Notice a train | 3 | `old-animal-stork` |
| Donkeys | Lavender End | Graze, Look about, Notice a train | 4 | `old-animal-donkey` |
| Seals | Saltwhistle | Lift its nose, Look about, Notice a train | 4 | `old-animal-seal` |
| Puffins | Saltwhistle | Bow its head, Look about, Notice a train | 3 | `old-animal-puffin` |
| Beavers | Coppermill | Nibble, Look about, Notice a train | 4 | `old-animal-beaver` |

### Butterflies, bees and fireflies (3)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Butterfly |  | 5 | `old-butterfly` |
| Bees |  | 1 | `old-bees` |
| Fireflies |  | 1 | `old-fireflies` |

### Trees and bushes (17)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Spruce |  | 4 | `old-tree-spruce` |
| Larch |  | 4 | `old-tree-larch` |
| Pine |  | 4 | `old-tree-pine` |
| Birch |  | 4 | `old-tree-birch` |
| Oak |  | 4 | `old-tree-oak` |
| Beech |  | 4 | `old-tree-beech` |
| Willow |  | 4 | `old-tree-willow` |
| Poplar |  | 4 | `old-tree-poplar` |
| Maple |  | 4 | `old-tree-maple` |
| Rowan |  | 4 | `old-tree-rowan` |
| Cherry in blossom |  | 4 | `old-tree-cherry` |
| Apple tree |  | 4 | `old-tree-apple` |
| Hazel bush |  | 4 | `old-tree-hazel` |
| Tea bush |  | 4 | `old-tree-tea` |
| Cypress |  | 4 | `old-tree-cypress` |
| Palm |  | 4 | `old-tree-palm` |
| Bamboo |  | 4 | `old-tree-bamboo` |

### Flowers (18)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Oxeye daisy | In the breeze, Somebody walks through | 2 | `old-flower-daisy` |
| Buttercup | In the breeze, Somebody walks through | 2 | `old-flower-buttercup` |
| Poppy | In the breeze, Somebody walks through | 2 | `old-flower-poppy` |
| Cornflower | In the breeze, Somebody walks through | 2 | `old-flower-cornflower` |
| Red clover | In the breeze, Somebody walks through | 2 | `old-flower-clover` |
| Cowslip | In the breeze, Somebody walks through | 2 | `old-flower-cowslip` |
| Lupin | In the breeze, Somebody walks through | 2 | `old-flower-lupin` |
| Foxglove | In the breeze, Somebody walks through | 2 | `old-flower-foxglove` |
| Bluebell | In the breeze, Somebody walks through | 2 | `old-flower-bluebell` |
| Gentian | In the breeze, Somebody walks through | 2 | `old-flower-gentian` |
| Edelweiss | In the breeze, Somebody walks through | 2 | `old-flower-edelweiss` |
| Alpenrose | In the breeze, Somebody walks through | 2 | `old-flower-alpenrose` |
| Marsh marigold | In the breeze, Somebody walks through | 2 | `old-flower-marigold` |
| Yellow flag iris | In the breeze, Somebody walks through | 2 | `old-flower-iris` |
| Dandelion clock | In the breeze, Somebody walks through | 2 | `old-flower-clock` |
| Garden tulip | In the breeze, Somebody walks through | 2 | `old-flower-tulip` |
| Lavender | In the breeze, Somebody walks through | 2 | `old-flower-lavender` |
| Sunflower | In the breeze, Somebody walks through | 2 | `old-flower-sunflower` |

### Grass (2)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| Patch of grass | In the breeze, Somebody walks through | 6 | `old-grass` |
| Meadow with wild flowers | In the breeze, Somebody walks through | 6 | `old-meadow` |

### Lights (1)

| Thing | What it does | Looks | Id |
|---|---|---|---|
| String of lights |  | 3 | `old-string-lights` |

### Smoke, steam and weather (4)

| Thing | Where | What it does | Looks | Id |
|---|---|---|---|---|
| Chimney smoke | Everywhere |  | 1 | `old-chimney-smoke` |
| An engine's steam | Everywhere |  | 1 | `old-engine-steam` |
| Falling snow | Snowbell |  | 1 | `old-weather-snowbell` |
| Falling leaves | Coppermill |  | 1 | `old-weather-coppermill` |

<!-- end of the list -->
