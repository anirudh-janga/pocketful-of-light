# One railway across the island

*Planned, not started. All plans: [README.md](README.md). Places: [ISLAND.md](ISLAND.md).*

**The wish, from the owner.** Trains are spread around the island, going
different ways and connecting different cities. The photographer changes
between them, and takes a particular train to reach a particular town.

## How it is now, and why it must change

- Every place has its own closed ring of track, about 1.2 km round, with one tunnel.
- The rings have nearly the same shape. Each was laid from the same pattern, so every place feels like the same loop with different scenery.
- All five trains circle in every place. None of them is going anywhere.
- Going to another town means tapping it on the map. The train you came on makes no difference.
- The map draws a line round the island, but it is only a picture.

It was made this way so that each place could be built and checked by itself.

## How it should be

- **One network.** Lines join the nine places. A train enters a place on one side, calls at its station and leaves on another.
- **Five trains, five routes.** Each belongs somewhere. At any moment they are in different parts of the island, or on the way between.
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
any other with one change at most. Until Highcrown and Lanternfall are built,
trains pass them inside a long tunnel.

### The shape of the line in each place

| Place | Shape |
|---|---|
| Edelbrook | A sweep round the lake and over the viaduct, in by one valley and out by another |
| Port Marigold | In along the sea bridge and beside the quay to the arched hall, where trains reverse |
| Highcrown | Along the river, under the walls and into the rock |
| Windmere | Long and straight beside the canal, over the drawbridge |
| Coppermill | Winding down beside the rapids |
| Snowbell | Two hairpins up to the pass |
| Lanternfall | Straight across the gorge on one high bridge |
| Saltwhistle | Along the beach, and out over the water to the pier |
| Lavender End | An easy S over the hills, between the rows |

## How it can be built

- **Still one place drawn at a time.** An iPad cannot hold the whole island. The journey between two places happens inside the train, in a tunnel, while the next one loads, as it does now.
- **A timetable in numbers.** One file says where every train is for any moment: in which place and how far along, or between which two. It uses no drawing and runs in Node. The map, the stations and the 3D view all ask it, so they cannot disagree.
- **The clock belongs to the page that stays** (`shell.js`), so trains elsewhere keep moving while you change places.
- **A place describes a line with two ends,** or more where routes meet, instead of a ring. `track.js`, `trains.js`, `camera.js`, `map.js` and several checks assume a ring today (`LOOP`), and this is the biggest part of the work.
- **A place shows only the trains that are there.** That is fewer than five at once, which also makes it lighter to draw.

## The stories

- [ ] **1. The timetable.** *I want every train to be going somewhere.*
  - Routes, stops and times for five trains over the whole network, as numbers only.
  - Checks over a full day: no two trains are on the same stretch of single line, every place is served, every place can be reached from every other, and nobody waits more than about two minutes for a train without the skip button.
  - Nothing changes yet for the player.
- [ ] **2. Lines with two ends.** *I want the train to arrive and leave.*
  - The engine can draw a line that comes in on one side and goes out on another. Edelbrook is the first to have one.
  - Trains appear and leave out of sight, in a tunnel, a cutting or thick woods. Never in plain view.
  - Every view, the interiors, walking, boats and the journal's moments still work.
- [ ] **3. A line of its own for every place.** *I want each town to feel different to arrive in.*
  - The six other open places get the shapes above. One pull request for each.
  - A check compares the shapes, turned and scaled, so no two can be alike again.
  - Landmark, station and homes are still seen from the line. Gradients stay under 7% and curves over 50 m.
- [ ] **4. Ride to the next town.** *I want to stay on the train and get there.*
  - Stay aboard past the last house and the journey goes on: indoors through the tunnel, then out into the next place on its route.
  - Your seat, view, hour and the train are as you left them. Sound does not stop.
  - Get down, and the train really goes on without you.
- [ ] **5. Which train goes where.** *I want to choose my train.*
  - The map shows every route in its train's colour, each train where it truly is, and which way it is going.
  - Each station has a board, in its own style, with the next trains and their stops.
  - Tap a town to see how to get there: "Take the Meadow Local, then change at Highcrown." It can skip the wait but never insists.
- [ ] **6. Changing trains.** *I want to wander from one train to another.*
  - Where two routes meet, both trains can be seen at the station within a few minutes of each other.
  - Following a different train from the map takes you to where it is.

## What this changes in the other plans

- It comes **before** Lanternfall and Highcrown, so that their lines are laid the new way the first time. The Lanternfall draft has a ring and needs a new line.
- **Round the island** (Island 12) becomes a ride on the Moonlight Sleeper.
- Some journal moments need a certain train in a certain place, such as the Mountain Goods beside Edelbrook's lake or the railcar at the tea gardens. Either the routes allow them or the moments move. The existing check that every moment can happen must still pass.
- `ISLAND.md` says a place needs a tunnel and its own ring. That holds until story 2 is merged.

## Questions for the owner

1. Are these the right routes, especially the Express from the sea to the snow?
2. Should tapping a town on the map still take you straight there, as a shortcut? The plan assumes yes, with going by train as the natural way.
