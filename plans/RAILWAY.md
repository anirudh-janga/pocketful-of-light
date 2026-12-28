# One railway across the island

*Planned, not started. All plans: [README.md](README.md). Needs the one map first: [ISLAND.md](ISLAND.md), stories 1 to 3.*

**The wish, from the owner.** Trains are spread around the island, going
different ways and connecting different cities. The photographer changes
between them, and takes a particular train to reach a particular town.

## Where we start from

The demo has one train on one loop, 532 units (1.6 km) round. Useful parts exist already:

- **The time alone says where a train is** (`src/world/timetable.ts`). Nothing is saved and nothing can drift.
- **The line is laid on the map** (`src/map/railway.ts`), with its slopes and curves tested against real mountain railways.
- **A train may be anywhere.** It moves even when nobody is near.

What does not exist: more than one line, station or train, lines with two ends, or points where they meet.

## How it should be

- **One network over the one map.** The line between two towns is real country, seen from the window. A tunnel is there because of a mountain, never to hide loading.
- **Five trains, five routes.** Each belongs somewhere. At any moment they are in different parts of the island.
- **You travel by train.** To reach Snowbell, take a train that goes there. If none does from here, change on the way.
- **Every line has its own shape:** along a quay, up a zigzag, straight across flat fields, over a gorge.

### A first set of routes

To be confirmed by the owner. Each runs to its last stop and back again.

| Train | Route | Its character |
|---|---|---|
| Lakeside Express | Port Marigold, Highcrown, Edelbrook, Snowbell | From the sea to the snow |
| Meadow Local | Edelbrook, Highcrown, Lavender End, Windmere | The slow way through the fields |
| Mountain Goods | Snowbell, Coppermill, Port Marigold, Highcrown | Timber and copper down to the harbour |
| Tea Garden Railcar | Lanternfall, Saltwhistle, Windmere, Lavender End | The eastern coast |
| Moonlight Sleeper | All round the island: Port Marigold, Coppermill, Snowbell, Lanternfall, Saltwhistle, Windmere, Lavender End, Highcrown | The grand tour, through the night |

Every place is served by at least two trains, and any place can be reached from
any other with one change at most. A place not built yet is open country with a
halt. Firnmere's green tank engine keeps its small loop, which meets the main line at
one station.

### The shape of the line in each place

| Place | Shape |
|---|---|
| Firnmere | A loop round the lake |
| Edelbrook | A sweep round the lake and over the viaduct, in by one valley and out by another |
| Port Marigold | In along the sea bridge and beside the quay to the arched hall, where trains reverse |
| Highcrown | Along the river, under the walls and into the rock |
| Windmere | Long and straight beside the canal, over the drawbridge |
| Coppermill | Winding down beside the rapids |
| Snowbell | Two hairpins up to the pass |
| Lanternfall | Straight across the gorge on one high bridge |
| Saltwhistle | Along the beach, and out over the water to the pier |
| Lavender End | An easy S over the hills, between the rows |

### How long you wait

At the proposed size of the island, the line all round is about 5,300 units. At today's 28 km/h that is some **34 minutes**, so
with one of each train you could wait a long time. Three things help, and story 1 finds the right mix by counting: main-line trains go
faster between towns, short routes come round more often, and one button lets the wait pass. The hour moves on with it.

## The stories

- [ ] **1. The network in numbers.** *I want every train to be going somewhere.*
  - Lines, stations, routes and times for five trains, as numbers only.
  - *Checks over a full day:* no two trains are on the same stretch of single line; every place can be reached from every other; the longest wait at each station is written down and agreed.
- [ ] **2. The line across the island.** *I want to look out all the way.*
  - Laid on the one map with bridges, cuttings and tunnels where the ground asks for them. Points and passing places where lines meet.
  - Slopes under 7% and curves over 50 m, as on the Bernina line. No two towns have a line of the same shape.
- [ ] **3. A second train.** *I want to choose where I go.*
  - Two trains on two routes, each with its own stations and doors. Needs [CODE.md](CODE.md) story 2. The others join as they are drawn ([TRAINS.md](TRAINS.md)).
  - Stay aboard past the last house and the journey simply goes on. Get down, and the train really goes on without you.
- [ ] **4. Which train goes where.** *I want to know my train.*
  - Each station has a board, in its own style, with the next trains and their stops.
  - The island map shows every route in its train's colour, and each train where it truly is. Tap a town to see how to get there. It never insists.
- [ ] **5. The Grand Tour.** *I want one long journey.*
  - All round the island on the Moonlight Sleeper. Get down at any stop, wander off, and carry on another day. Nothing is lost by dawdling.

## Questions for the owner

1. Are these the right routes, especially the Express from the sea to the snow?
2. May the map also take you straight to a town, as a shortcut? The plan assumes yes, with going by train or on foot as the natural way.
