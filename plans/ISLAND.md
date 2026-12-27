# The Island

*All plans: [README.md](README.md). How you explore it: [PHOTOGRAPHER.md](PHOTOGRAPHER.md).*

The valley becomes one stop on a railway round a large island. An 8-bit map
shows the whole island with every train moving on it. Tap a train to follow it.

**What stays true:** the hand-drawn look, no people, no timers, no failing. You
can ride, walk or row through every place, and take pictures.

**How the island is made.** Every place is its own hand-built landscape, about
as large as the valley, with its own ring of track. Long tunnels join the
places. (The rings will become one network: see [RAILWAY.md](RAILWAY.md).) Only one place is drawn in 3D at a time, so an iPad can keep up; the
trains everywhere else keep running on the map. Going to another place shows
the inside of a tunnel for a moment while it loads.

**Uniqueness, measured.** No two places share a building design, station,
colour palette or main landmark. A check compares them.

## The places

Two cities, three towns and four villages. Counts are what `npm test` measures today.

| Place | Kind | Landscape | Station | Landmark | Only here | Buildings |
|---|---|---|---|---|---|---|
| **Edelbrook** | Village | Alpine valley, lakes, waterfall, tea gardens | Red village halt with a clock | The long viaduct | Tea gardens, the quiet moonlit lakes | 46 |
| **Port Marigold** | City | Harbour bay, sea on one side | Marigold Central, a glass and iron arched hall | Striped lighthouse on the breakwater | Dolphins, fishing boats, the sea bridge | 228 |
| **Windmere** | Town | Flat green land, canals | White boards beside a canal | A row of windmills | Storks, tulip fields, the drawbridge | 72 |
| **Coppermill** | Town | Autumn forest, rapids, old quarry | Copper dome beside the sawmill | The great waterwheel | Beavers, copper roofs | 62 |
| **Snowbell** | Village | High snowy pass | Snow shed with a stove and a bell | Ice cave | Snow bear and cubs, reindeer, frozen lake, northern lights | 55 |
| **Saltwhistle** | Village | Beaches, sea stacks, tide pools | At the end of a wooden pier | The Whistling Arch | Seals, puffins, the lagoon huts | 64 |
| **Lavender End** | Village | Rolling purple and gold fields | Stone halt under wisteria | Hilltop dovecote | Donkeys, lavender, sunflowers | 51 |
| **Lanternfall** | Town | Deep gorge with waterfalls | On the middle of a bridge | Seven-storey pagoda | A panda, hundreds of paper lanterns | *to build* |
| **Highcrown** | City | A great rock above a river bend | Vaulted hall under the castle rock | Castle with blue roofs | A peacock, city walls, spires | *to build* |

### Buildings of the open places

- **Edelbrook:** flower-balcony chalet, thatched cottage, timbered house, water mill, stone farmhouse, hay barn, chapel, shepherd hut, tea house.
- **Port Marigold:** tall harbour house, arcade house, fish market, tiled-dome church, customs house, boathouse, lighthouse.
- **Windmere:** step-gabled house, bell-gabled house, thatched farm, cheese weigh house, glasshouse, windmill.
- **Coppermill:** copper-roofed house, copper works, sawmill, woodcutter cottage, coppersmith, wheel house.
- **Snowbell:** log cabin, inn, stave church, bakehouse, sled barn.
- **Saltwhistle:** hut on stilts, net shed, boat house, beach huts, bandstand, ice cream parlour.
- **Lavender End:** vine-covered farm, hill village house, lavender still, bell chapel, dry-stone hut, dovecote, blue shop.

## The two still to build

### Lanternfall

*A town that hangs its lanterns over a waterfall.*

- **Land.** A river has cut a deep gorge through green hills. The town stands on ledges down both sides, joined by lanes and steps. Two thin waterfalls, the Veil and the Ribbon, drop from the high ground. A pool lies below, and tall green towers of rock stand apart in the mist.
- **Line.** A ring about 14 to 17 units up, crossing the gorge twice. The station is an open timber hall in the middle of the southern bridge, so getting down needs a way off the bridge at each end.
- **Buildings.** Ledge tea house with a balcony, noodle shop with cloth over the door, small home with a moon-shaped door, lantern maker's workshop, red gate with stone lanterns, and the pagoda.
- **Colours.** Dark timber, warm paper windows, slate-blue and grey-green tiles, and red kept for lanterns and the gate.
- **Night.** This is the place to be after dark: lanterns under every eave, along the bridge and down the paths, reflected in the pool. Soft light, never glare, and enough dark left for them to matter.
- **Animal.** A panda in the bamboo: eating, rolling over, asleep against a rock.
- **Viewpoints.** The lantern pool, the upper ledge, under the bridge.
- **Moments.** The pagoda in golden light; the bridge and a train after dark; the panda at lunch.
- **Measured.** The pagoda stands between 28 and 46 m (Horyu-ji's, with five floors, is 32.5 m). Streams stay in their banks, and the lake holds water.
- **Where it stands.** A first draft of the land, the buildings and the curled roofs is in [drafts/lanternfall](drafts/lanternfall/README.md). It has never been run.

### Highcrown

*A castle city on a rock, lit window by window at dusk.*

- **Land.** One great rock in the bend of a wide river, with city streets wrapped round its foot and a road winding up to the castle. Low hills and vineyards beyond. `lib/cliffs.js` already draws layered rock.
- **Line.** Follows the river, passes under the city walls, and runs into the rock itself.
- **Station.** A vaulted stone hall cut into the rock beneath the castle, with grand steps up to the city.
- **Buildings.** Stone town house with a steep roof, corner house with a turret, spired church, covered bridge gate, market hall, wall tower, and the castle.
- **Colours.** Pale warm stone, blue slate, and a little gold at the tips of the spires. No other place has blue roofs in number.
- **Night.** Lit windows by the hundred, climbing the rock.
- **Animal.** A peacock in the castle garden, which opens its tail when it is in the mood.
- **Viewpoints.** The castle terrace, the river bank opposite, the station steps.
- **Moments.** The castle in golden light; the peacock with its tail open; the city after dark with a train below.
- **Measured.** The castle stands between 30 and 66 m (Neuschwanstein's highest tower is 65 m). Everything on the rock can be reached on foot.
- **Watch.** This will be the heaviest place to draw. Port Marigold, with 228 buildings, is the most so far.

**Trains.** Five trains, described in [TRAINS.md](TRAINS.md), serve the whole
island rather than two for each place.

## The stories

One story is one pull request. Before it merges the site builds, every check
passes, and day and night pictures of it have been looked at.

- [x] **1. The plan.** This file.
- [x] **2. The island map.** *I want to see the whole island and pick a train.*
  - One 8-bit map of the island: sea, beaches, hills, snow, forest, and all nine places drawn as their own small pictures.
  - Every open place's trains move on the map, and match where they are in 3D.
  - Tap a train, on the map or in a list beside it, to follow it. The map opens with one button and closes the same way.
  - Places not built yet are marked, and say so when tapped.
- [x] **3. Many places, one railway.** *I want to go anywhere on the island.*
  - The game can load any place by name; Edelbrook looks and measures the same as before.
  - Choosing a place on the map takes your train through a tunnel, and you come out of it there. Album, journal, hour and settings come along.
  - `npm test` measures every place in seconds without a browser, against real-world figures (`valley/test/standards.mjs`).
- [x] **4. Port Marigold.** Sea to the horizon, harbour boats, the hall, the lighthouse sweeping at night.
- [x] **5. Snowbell.** Snow on everything, a frozen lake, northern lights, snow falling.
- [x] **6. Windmere.** Canals, turning windmills, tulip stripes, the drawbridge.
- [ ] **7. Lanternfall.** The gorge, the bridge station, hundreds of paper lanterns.
- [x] **8. Saltwhistle.** Waves on the sand, sea stacks, the pier.
- [ ] **9. Highcrown.** The castle rock, city walls, lit windows by the hundred.
- [x] **10. Lavender End.** Fields in rows, bees, the cypress avenue.
- [x] **11. Coppermill.** Autumn woods, rapids, the great wheel.
  - *Stories 4 to 11 are each done when:* the train passes the landmark, station and homes on every lap; nothing floats, sinks or overlaps the line; the place has five building designs and one animal found nowhere else; it has its own journal page and two special moments.
  - *Since the photographer came along, also when:* every door and viewpoint can be reached on foot from the platform, open water has a boat to row, and nothing looks unfinished from close by.
- [ ] **12. Round the island.** *I want one long journey.*
  - The Grand Tour, on any of the five trains, visits every place in turn, one lap at each, and the map shows how far you have come.
  - You can get down at any stop, wander off, and carry on with the next train. Nothing is lost by dawdling.
  - Each stop is stamped in the journal once it has been visited, with your favourite picture of it.
  - It can be left and picked up again another day.
- [ ] **13. Island opening day.** A full play-through at iPad and phone size, every place visited, and pictures from each.
  - In each place: arrive by tunnel, get down, reach the landmark, row if there is water, photograph its animal, and climb aboard again. No errors.
  - Memory comes back after every journey, going round all nine places twice.
  - The map has no place still marked as not built.
