# One island

*Planned, not started. All plans: [README.md](README.md). Today there is one valley: [DEMO.md](DEMO.md). The line between the towns: [RAILWAY.md](RAILWAY.md).*

**The wish, from the owner.** One large island you can walk right across, with cities, towns and villages that are each
their own, and an 8-bit map of it all.

In the first game each place was a separate world, loaded one at a time, with a tunnel in between. That is gone. There is
**one map and one world**: you see the next hills, walk over them, and are there.

## How it is made

- **One plan for the whole island,** in the layers the valley uses now: mountains, water, railway and lanes, towns, plants, animals ([ARCHITECTURE.md](../ARCHITECTURE.md#1-the-map)).
- **Squares.** Only what is near you has shapes and a life. Far land is drawn simply but is always there.
- **Nothing is loaded in front of you.** No tunnel or curtain hides a change of place.
- **Places are data.** Each has its colours, its buildings and what grows and lives there, handed to the engine. The engine never names a place.
- **The first seven are kept** as numbers in [maps/](../maps/README.md). Their ground, water, lanes and homes are set down on the new map. Their buildings are drawn again, one at a time.

### How large

A first proposal, to be tried in story 1. The kept island map is 400 dots wide. At **7.5 units to a dot** the island is about
2,400 by 1,400 units, or 7 by 4 km. Each kept place is 300 by 250 units, and they lie 520 units or more from each other.

| From one town to the nearest | About |
|---|---|
| Walking, at today's pace | 9 minutes and up, or 4 if you hurry |
| By train, at today's speed | 4 minutes and up |

Far enough for real country between them, near enough to walk for the pleasure of it.

## The places

Two cities, three towns and four villages, and Firnmere. No two share a building design, station, colours or main landmark.
The number of buildings is what each had in the first game.

| Place | Kind | Landscape | Station | Landmark | Only here | Buildings |
|---|---|---|---|---|---|---|
| **Firnmere** | Village | A lake under a glacier | Station house on the lake loop | The glacier | *In the game now* | see [DEMO.md](DEMO.md) |
| **Edelbrook** | Village | Alpine valley, lakes, waterfall, tea gardens | Red village halt with a clock | The long viaduct | Tea gardens, the quiet moonlit lakes | 46 |
| **Port Marigold** | City | Harbour bay, sea on one side | Marigold Central, a glass and iron arched hall | Striped lighthouse on the breakwater | Dolphins, fishing boats, the sea bridge | 228 |
| **Windmere** | Town | Flat green land, canals | White boards beside a canal | A row of windmills | Storks, tulip fields, the drawbridge | 72 |
| **Coppermill** | Town | Autumn forest, rapids, old quarry | Copper dome beside the sawmill | The great waterwheel | Beavers, copper roofs | 62 |
| **Snowbell** | Village | High snowy pass | Snow shed with a stove and a bell | Ice cave | Snow bear and cubs, reindeer, frozen lake, northern lights | 55 |
| **Saltwhistle** | Village | Beaches, sea stacks, tide pools | At the end of a wooden pier | The Whistling Arch | Seals, puffins, the lagoon huts | 64 |
| **Lavender End** | Village | Rolling purple and gold fields | Stone halt under wisteria | Hilltop dovecote | Donkeys, lavender, sunflowers | 51 |
| **Lanternfall** | Town | Deep gorge with waterfalls | On the middle of a bridge | Seven-storey pagoda | A panda, hundreds of paper lanterns | *new* |
| **Highcrown** | City | A great rock above a river bend | Vaulted hall under the castle rock | Castle with blue roofs | A peacock, city walls, spires | *new* |

### Buildings to draw again

- **Edelbrook:** flower-balcony chalet, thatched cottage, timbered house, water mill, stone farmhouse, hay barn, chapel, shepherd hut, tea house.
- **Port Marigold:** tall harbour house, arcade house, fish market, tiled-dome church, customs house, boathouse, lighthouse.
- **Windmere:** step-gabled house, bell-gabled house, thatched farm, cheese weigh house, glasshouse, windmill.
- **Coppermill:** copper-roofed house, copper works, sawmill, woodcutter cottage, coppersmith, wheel house.
- **Snowbell:** log cabin, inn, stave church, bakehouse, sled barn.
- **Saltwhistle:** hut on stilts, net shed, boat house, beach huts, bandstand, ice cream parlour.
- **Lavender End:** vine-covered farm, hill village house, lavender still, bell chapel, dry-stone hut, dovecote, blue shop.

Their sketches are in the catalogue, each under the name of its place.

### Highcrown

*A castle city on a rock, lit window by window at dusk.* [Lanternfall](LANTERNFALL.md) has a plan of its own.

- **Land.** One great rock in the bend of a wide river, with city streets wrapped round its foot and a road winding up to the castle. Low hills and vineyards beyond.
- **Line.** Follows the river, passes under the city walls, and runs into the rock itself.
- **Station.** A vaulted stone hall cut into the rock beneath the castle, with grand steps up to the city.
- **Buildings.** Stone town house with a steep roof, corner house with a turret, spired church, covered bridge gate, market hall, wall tower, and the castle.
- **Colours.** Pale warm stone, blue slate, and a little gold at the tips of the spires. No other place has blue roofs in number.
- **Night.** Lit windows by the hundred, climbing the rock.
- **Animal.** A peacock in the castle garden, which opens its tail when it is in the mood.
- **Viewpoints.** The castle terrace, the river bank opposite, the station steps.
- **Measured.** The castle stands between 30 and 66 m (Neuschwanstein's highest tower is 65 m). Everything on the rock can be reached on foot.

## The stories

- [ ] **1. The island in numbers.** *I want to see where everything lies.*
  - One plan holds the coast, mountains, rivers and the ground between places. The seven kept places and Firnmere are set down on it, and their edges run into the country round them. No homes or railway yet.
  - The plan allows many lakes, stations and lines. Today's has one of each.
  - *Checks, without a browser:* water runs downhill to the sea; no step or crease along any edge; no kept place is changed inside its middle; you can walk from every town to every other.
- [ ] **2. Squares.** *I want to walk on and on without a pause.*
  - Things are placed, woken and let go square by square. Each square has dice of its own, so it is the same whichever way you came.
  - *Checks:* a square built alone and beside its neighbours is the same; walking right across and back gives the same world; memory comes back; no frame waits for a square. Needs [ENGINE.md](ENGINE.md) story 4.
- [ ] **3. The far country.** *I want to see the snow of Snowbell from the lavender.*
  - The whole island's shape is there in the distance, simply drawn, and gains detail as you come. The sea lies all round.
  - *Checks:* walking towards a far hill, no step shows; the check from [ENGINE.md](ENGINE.md) story 2 covers land as well.
- [ ] **4. The first town comes back.** Edelbrook, beside Firnmere's country: its own station, buildings, tea gardens and lakes, drawn the new way.
- [ ] **5. The other six,** one place at a time, each split into as many pull requests as it needs.
- [ ] **6. The island map.** *I want to see where I am, and what lies beyond.*
  - One 8-bit map, drawn from the same plan as the world, so the two cannot disagree. It shows you, every train and every town.
  - It is the one thing in the game drawn in 8-bit style.
- [ ] **7. [Lanternfall](LANTERNFALL.md)** and **8. Highcrown.**
- [ ] **9. Opening day.** Walked right across, ridden all round, and played at desktop, tablet and phone size, with pictures from every place.

*A place is done when:* its station, landmark and homes are seen from the line; nothing floats, sinks or overlaps; every door and
viewpoint can be reached on foot; it has at least five buildings and one animal found nowhere else; open water has a boat, once there are
boats; and it holds up from half a metre away, day and night, in all four seasons.

## Questions for the owner

1. **Is this size right?** Closer towns mean shorter rides. Further ones mean more empty country to fill.
2. **Where does Firnmere lie?** The plan suggests high in the mountains between Edelbrook and Snowbell, as a tenth place.
