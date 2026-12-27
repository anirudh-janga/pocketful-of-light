# The Island

The valley becomes one stop on a railway round a large island. An 8-bit map
shows the whole island with every train moving on it. Tap a train to follow it.

**What stays true** (see VALLEY.md): the hand-drawn look, no people, no timers,
no failing, nothing to steer. You follow a train and take pictures.

**How the island is made.** Every place is its own hand-built landscape, about
as large as the valley, with its own ring of track. Long tunnels join the
places. Only one place is drawn in 3D at a time, so an iPad can keep up; the
trains everywhere else keep running on the map. Going to another place shows
the inside of a tunnel for a moment while it loads.

**Uniqueness, measured.** No two places share a building design, station,
colour palette or main landmark. A check compares them.

## The places

| Place | Kind | Landscape | Buildings | Station | Landmark | Its trains |
|---|---|---|---|---|---|---|
| **Edelbrook** | Village | Alpine valley, lakes, tea gardens (built) | Chalets, thatched cottages | Red village halt with a clock | The long viaduct | Lakeside Express, Meadow Local, Mountain Goods, Tea Garden Railcar |
| **Port Marigold** | City | Harbour bay, sea on one side | Tall narrow houses in sunny colours, stepped up from the quay | Glass and iron arched hall with a clock tower | Striped lighthouse on the breakwater | Marigold Flyer (cream and gold, streamlined), Harbour Crane Goods |
| **Highcrown** | City | A great rock above a river bend | Stone town houses, spires, city walls | Vaulted hall under the castle rock, with grand steps | Castle with blue roofs | Royal Blue, Castle Mail |
| **Lanternfall** | Town | Deep gorge with waterfalls | Dark timber tea houses on ledges, upturned roofs | Built on the middle of a bridge | Seven-storey pagoda | Lantern Limited (red lacquer), Bamboo Goods |
| **Windmere** | Town | Flat green land, canals, tulip fields | Brick canal houses with stepped gables | White boards beside a canal, with a drawbridge | A row of windmills | Tulip Tram (green and white), Cheese Goods |
| **Coppermill** | Town | Autumn forest, rapids, old quarry | Log and brick workshops with green copper roofs | Copper dome beside the sawmill | The giant waterwheel | Copperhead (polished copper), Timber Jack |
| **Snowbell** | Village | High snowy pass, frozen lake, northern lights | Log cabins under deep snow | Snow shed with a stove and a bell | Ice cave | Snowplough Bess, Northern Sleeper |
| **Saltwhistle** | Village | Beaches, sea stacks, tide pools | Painted huts on stilts | At the end of a wooden pier | Sea arch | Seaside Rambler (open sides), Fish Goods |
| **Lavender End** | Village | Rolling purple and gold fields | Honey stone farmhouses, blue shutters | Stone halt under wisteria | Hilltop dovecote and cypress avenue | Bumblebee Railbus, Harvest Goods |

Two cities, three towns and four villages.

**Trains.** Five trains, described in [TRAINS.md](TRAINS.md), serve the whole island
instead of two for each place. The last column above is kept only as an idea book
for their liveries and loads.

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
- [ ] **6. Windmere.** Canals, turning windmills, tulip stripes, the drawbridge.
- [ ] **7. Lanternfall.** The gorge, the bridge station, hundreds of paper lanterns.
- [ ] **8. Saltwhistle.** Waves on the sand, sea stacks, the pier.
- [ ] **9. Highcrown.** The castle rock, city walls, lit windows by the hundred.
- [ ] **10. Lavender End.** Fields in rows, bees, the cypress avenue.
- [ ] **11. Coppermill.** Autumn woods, rapids, the great wheel.
  - *Stories 4 to 11 are each done when:* the train passes the landmark, station and homes on every lap; nothing floats, sinks or overlaps the line; the place has five building designs and one animal found nowhere else; it has its own journal page and two special moments.
- [ ] **12. Round the island.** *I want one long journey.*
  - The Grand Tour, on any of the five trains, visits every place in turn, one lap at each, and the map shows how far you have come.
- [ ] **13. Island opening day.** A full play-through at iPad and phone size, every place visited, and pictures from each.
