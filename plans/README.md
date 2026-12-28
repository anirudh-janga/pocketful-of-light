# The plans

Everything we mean to build, what is finished, and why it is the way it is.
Start here, then open the plan you need.

> **The game was written again from the start, in TypeScript.** What players see today is [the demo](DEMO.md). Plans below that say
> "built" or "finished" were built in the first game. That work is kept in the git history at commit `9f0f056`, where the paths
> under `valley/` are, its drawings are in the catalogue, and its places in [maps/](../maps/README.md).

| Plan | What it covers | Where it stands |
|---|---|---|
| [DEMO.md](DEMO.md) | **What the game is today.** One valley, built the new way | Built |
| [PHOTOGRAPHER.md](PHOTOGRAPHER.md) | **The current direction.** You, on foot, with a camera | 3 of 7 stories built |
| [ENGINE.md](ENGINE.md) | **How details are made.** Procedural generation, finer as you come closer, blended without a jump | The core is built; its other stories are not |
| [RAILWAY.md](RAILWAY.md) | One network: trains that travel between towns instead of circling in each | Planned, not started |
| [DESKTOP.md](DESKTOP.md) | Desktop first: mouse and keys, large screens, quality | Planned, not started |
| [CODE.md](CODE.md) | Readable code, TypeScript, smaller files, a trial of modelled animals | TypeScript done by the rewrite. The modelled fox is on hold |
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

1. **The owner looks at the demo and the catalogue**, and says what to improve.
2. **Objects, one at a time:** drawn again with more detail, judged in the catalogue, then let in. [DETAILS.md](DETAILS.md), [TRACK.md](TRACK.md) and [CARRIAGES.md](CARRIAGES.md) say what each needs.
3. **Squares, then one map for the island** ([ARCHITECTURE.md](../ARCHITECTURE.md)), with the seven kept places on it. Needs a plan of its own.
4. **One railway across the island** ([RAILWAY.md](RAILWAY.md)), and boats again.
5. Everything else: the camera, wildlife, large screens, Lanternfall, Highcrown and opening day.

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
| The game is written again in TypeScript, small first: one valley with a train, a railway, a few homes, grass and a few objects | Basics and architecture first, details later |
| Objects are built and tested alone, and we control which are let in to the world | The gate and the lifecycle |
| The catalogue is hidden from players. Its link is in the README | It is for reviewing and developing |
| Oddities are written down in the code, and each can be watched alone | So that they do not come back |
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

- What is rough in the demo is listed in [DEMO.md](DEMO.md).
- The checks run without a graphics chip, so real speed is unknown on any computer or tablet. The feel of the mouse and touch, and Safari itself, are untried too.
- Nobody has listened to the sound mix.
