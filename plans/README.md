# The plans

Everything we mean to build, what is finished, and why it is the way it is.
Start here, then open the plan you need.

| Plan | What it covers | Where it stands |
|---|---|---|
| [PHOTOGRAPHER.md](PHOTOGRAPHER.md) | **The current direction.** You, on foot, with a camera | 3 of 7 stories built |
| [RAILWAY.md](RAILWAY.md) | One network: trains that travel between towns instead of circling in each | Planned, not started |
| [TRACK.md](TRACK.md) | Rails, sleepers and stones, worth looking at from close by | Planned, not started |
| [ISLAND.md](ISLAND.md) | The nine places, the map, the journeys between them | 9 of 13 stories built; 7 of 9 places open |
| [LANTERNFALL.md](LANTERNFALL.md) | The gorge town of lanterns, still to be built | Planned, not started |
| [TRAINS.md](TRAINS.md) | The five trains, outside | Finished |
| [INTERIORS.md](INTERIORS.md) | The five trains, inside | Finished |
| [VALLEY.md](VALLEY.md) | The first valley, and the look of everything | Finished |
| [references/](../references/README.md) | Photographs of real things to draw from, with their licences | Track, wildlife, interiors, trains |

"Built" means coded, checked and ticked in its plan. It reaches players when its
pull request is merged to `main`.

## What comes next, in order

1. **The track, close up** (Track 1 to 3)
2. **One railway across the island** (Railway 1 to 6)
3. **Wildlife, close up** (Photographer 4)
4. **The camera** (Photographer 5)
5. **Homes and lanes, close up** (Photographer 6)
6. **Lanternfall** (Lanternfall 1 to 4)
7. **Highcrown** (Island 9)
8. **Round the island** (Island 12)
9. **Opening day** (Island 13), which also finishes Photographer 7

The railway comes before new places because everything built on a ring of track would have to
be laid again. Wildlife, the camera and homes do not depend on it. Anything built after a story follows its rules: a place opened after
story 6 needs yards and signposts too.

## What the owner has decided

These come from the owner's own words. Do not undo one without asking.

| Decision | Why |
|---|---|
| You are a photographer in first person. Get down at any station, ride any train or boat, walk anywhere on the island | The point of the game is to enjoy the ride and take pictures |
| Trains travel between towns on different routes, and you take a particular train to reach a town | Today every place has the same loop, with all five trains on it |
| The track needs depth, drawn from pictures of real track | You stand beside it now |
| Reference pictures are kept in the repository | So the next person can look at the same things |
| Everything goes on `main`, which is the default branch | One place to look, and what is there is what is published |
| All the views from outside stay, for trains and for boats | The owner likes them |
| No feet or hands are drawn. Grass and flowers move as you pass instead | It should feel natural, not simulated |
| Point and shoot, for now | Simple first; lenses and settings may come later |
| Small things matter most | Pictures are taken from close by |
| Hand drawn, not brush strokes and not pixels. Only the island map is 8-bit | Earlier versions in those styles were tried and turned down |
| Grass and cozy homes come first | "Grass is everything in this game" |
| Never any people | Every attempt looked wrong; animals bring the life |
| Animals are small, cute and rounded | Details come from photographs, but they stay storybook animals |
| Only sounds of the natural world, and a quiet train | No horns, robotic sounds or generated effects |
| Four or five trains, each unlike the others | Better to improve one than add another |
| Every city, town, village and station is its own | Nothing reused in new colours |
| Details come from pictures of real things | Look first, then draw |
| Views go indoors in a tunnel, with soft strip lighting | There is nothing to see outside |
| The old pixel game is gone | Only in the git history now |

## How a story is finished

A story is one pull request. It is done when:

1. every criterion under it is true, and each one that can be measured has a check;
2. `npm test`, `npm run build` and `npm run check` all pass;
3. pictures of it have been looked at, by day and by night, at iPad and phone size;
4. it is ticked in its plan in the same pull request, and the table above is updated;
5. `README.md` says so if the player can do something new, and `AGENTS.md` if the project works differently.

The working rules for code, tests and sources are in [AGENTS.md](../AGENTS.md).

## Known gaps

- Up close, the sleepers float above flat gravel. See [TRACK.md](TRACK.md).
- Every place has a closed ring of track, all much the same shape, and all five trains run in each. See [RAILWAY.md](RAILWAY.md).
- Nothing has been tried on a real iPad: speed, the feel of the thumb stick, and Safari itself.
- Nobody has listened to the sound mix. Loudness and balance were measured only.
- In a narrow canal the view alongside a rowing boat has to look down steeply.
- No photograph of the inside of a real *Red Arrow* was found, so that room follows other railcars of its day.
