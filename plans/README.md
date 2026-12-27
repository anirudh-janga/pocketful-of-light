# The plans

Everything we mean to build, what is finished, and why it is the way it is.
Start here, then open the plan you need.

| Plan | What it covers | Where it stands |
|---|---|---|
| [PHOTOGRAPHER.md](PHOTOGRAPHER.md) | **The current direction.** You, on foot, with a camera | 3 of 7 stories built |
| [ENGINE.md](ENGINE.md) | **How details are made.** Procedural generation, finer as you come closer, blended without a jump | Planned, not started |
| [RAILWAY.md](RAILWAY.md) | One network: trains that travel between towns instead of circling in each | Planned, not started |
| [DESKTOP.md](DESKTOP.md) | Desktop first: mouse and keys, large screens, quality | Planned, not started |
| [CODE.md](CODE.md) | Readable code, TypeScript, smaller files, a trial of modelled animals | Planned, not started |
| [TRACK.md](TRACK.md) | Rails, sleepers and stones, worth looking at from close by | Planned, not started |
| [ISLAND.md](ISLAND.md) | The nine places, the map, the journeys between them | 9 of 13 stories built; 7 of 9 places open |
| [LANTERNFALL.md](LANTERNFALL.md) | The gorge town of lanterns, still to be built | Planned, not started |
| [TRAINS.md](TRAINS.md) | The five trains, outside | Finished |
| [INTERIORS.md](INTERIORS.md) | The five trains, inside | Finished |
| [CARRIAGES.md](CARRIAGES.md) | A room in every carriage, and walking through the train | Planned, not started |
| [CATALOGUE.md](CATALOGUE.md) | Everything we draw, listed, and the page that shows each thing alone | Built. Waiting for the owner's remarks |
| [DETAILS.md](DETAILS.md) | What the first look through the catalogue found, from gliding animals to a plain seashell | Planned, not started |
| [VALLEY.md](VALLEY.md) | The first valley, and the look of everything | Finished |
| [references/](../references/README.md) | Photographs of real things to draw from, with their licences | Track, wildlife, interiors, trains |

"Built" means coded, checked and ticked in its plan. It reaches players when its
pull request is merged to `main`.

## What comes next, in order

1. **Readable lines, then TypeScript set up** (Code 1 and 2)
2. **The detail engine** and one farmhouse (Engine 1 to 3), then the fox (Engine 4)
3. **Small things, worth a close look** (Details 1 to 7), made as recipes. The rest of Engine 5 to 7 goes along with whatever is being drawn
4. **Mouse and keyboard** (Desktop 1)
5. **The track, close up** (Track 1 to 3)
6. **One map for the whole island** (steps 3 to 5 in [ARCHITECTURE.md](../ARCHITECTURE.md)). Needs a plan of its own first
7. **One railway across the island** (Railway 1 to 6)
8. **A room in every carriage** (Carriages 1 to 7)
9. **A large screen, and quality for strong computers** (Desktop 2 and 3, Engine 8)
10. **Wildlife, close up** (Photographer 4)
11. **The camera** (Photographer 5)
12. **Homes and lanes, close up** (Photographer 6)
13. **Lanternfall** (Lanternfall 1 to 4)
14. **Highcrown** (Island 9)
15. **Round the island** (Island 12)
16. **Every main browser** (Desktop 4) and **Opening day** (Island 13), which also finishes Photographer 7

The rest of the move to TypeScript, and splitting large files (Code 3 and 4), happens
along the way: a file is moved or split just before it gets real work.

The railway comes before new places, because everything built on a ring of track
would have to be laid again. A place opened after Photographer 6 needs yards and
signposts too.

## What the owner has decided

These come from the owner's own words. Do not undo one without asking.

| Decision | Why |
|---|---|
| It is an open world: a photographer explores the island and takes pictures from all kinds of places | The heart of the game |
| The island and its towns are fictional, but based in reality | Everything in it is inspired by real things |
| It is a work in progress and says so at the top of the README | It will go on being improved |
| One island you can walk right across. The map is a description, the state is what is happening now, and the two are kept apart | An open world. See [ARCHITECTURE.md](../ARCHITECTURE.md) |
| Behaviour is pure functions with the state kept separately, not subclasses | Easy to test, replay and show in the catalogue |
| Details come from procedural generation. Rough far away, finer as the frame gets closer, blended so the player never notices | Real detail at arm's length, without a stutter |
| You are a photographer in first person. Get down at any station, ride any train or boat, walk anywhere on the island | The point of the game is to enjoy the ride and take pictures |
| Trains travel between towns on different routes, and you take a particular train to reach a town | Today every place has the same loop, with all five trains on it |
| The track needs depth, drawn from pictures of real track | You stand beside it now |
| Every object is drawn on its own and shown in a catalogue, with everything it can do | The owner looks closely at each one there and says what to improve |
| Reference pictures are kept in the repository | So the next person can look at the same things |
| Everything goes on `main`, which is the default branch | One place to look, and what is there is what is published |
| It is a web game, and desktop comes first. Tablets and phones still work, second | Changed from iPad first |
| TypeScript, moved to step by step | Catches mistakes early as the game grows |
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
| Every carriage has its own room, not just one on each train | You can turn into any of them, and should find something there |
| Views go indoors in a tunnel, with soft strip lighting | There is nothing to see outside |
| The old pixel game is gone | Only in the git history now |

## How a story is finished

A story is one pull request. It is done when:

1. every criterion under it is true, and each one that can be measured has a check;
2. `npm test`, `npm run build` and `npm run check` all pass;
3. pictures of it have been looked at, by day and by night, at desktop size first, then tablet and phone;
4. it is ticked in its plan in the same pull request, and the table above is updated;
5. `README.md` says so if the player can do something new, and `AGENTS.md` if the project works differently.

The working rules for code, tests and sources are in [AGENTS.md](../AGENTS.md).

## Known gaps

- Up close, the sleepers float above flat gravel. See [TRACK.md](TRACK.md).
- Every place has a closed ring of track, all much the same shape, and all five trains run in each. See [RAILWAY.md](RAILWAY.md).
- The checks run without a graphics chip, so real speed is unknown on any computer or tablet. The feel of the mouse and thumb stick, and Safari itself, are untried too.
- The thumb stick is shown on desktops as well. See [DESKTOP.md](DESKTOP.md).
- Nobody has listened to the sound mix. Loudness and balance were measured only.
- In a narrow canal the view alongside a rowing boat has to look down steeply.
- No photograph of the inside of a real *Red Arrow* was found, so that room follows other railcars of its day.
