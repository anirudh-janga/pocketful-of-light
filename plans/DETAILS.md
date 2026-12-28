# Small things, worth a close look

*Planned, not started. All plans: [README.md](README.md). Every object: [CATALOGUE.md](CATALOGUE.md). Pictures: [references](../references/README.md).*

**The wish, from the owner.** See each object by itself, find what is weak, and
improve it there. This game is all about small details, because we take pictures.

This plan holds what we found on the first look through the catalogue. Nearly all of it is about
drawings of the **first game**, which are not in the new one. They are not mended there: the list says what each has to get right
when it is **drawn again** as a thing in `src/things/`. The owner's own remarks are added as they come.

## In the new game

| Thing | What is wrong | Look at | Story |
|---|---|---|---|
| Fox | Its legs step, but it sits stiffly, like a wedge | `fox/0/sit` | 1 |
| Wild flowers | Few and plain | `flowers` | [VALLEY.md](VALLEY.md) 1 |
| Spruce | Needles are large, flat stars | `spruce` | [VALLEY.md](VALLEY.md) 2 |
| Glacier | The end of it is a plain step | `land-ice` | [VALLEY.md](VALLEY.md) 6 |

Cow, fox and duck are drawn again. Cow and fox walk with feet that stay where they are put, which `test/animals.ts` checks.

## In the drawings of the first game

Open the [catalogue](https://anirudh-janga.github.io/train-game/catalogue.html) and add the
name in the third column to the address, after `#`.

| Thing | What is wrong | Look at | Story |
|---|---|---|---|
| Fox, hedgehog, hen's chicks | They glide. The legs are part of the body and never move | `old-animal-fox/0/walk` | 1 |
| Rabbit, squirrel | They jump in one stiff piece; the back legs do not push | `old-animal-rabbit/0/hop` | 1 |
| Cow, sheep, goat, deer and all that graze | They never take a step. Each stands on one spot for ever, turning a little without lifting a foot | `old-animal-cow` | 1 |
| Butterfly | Flat wings of one colour, no markings, no feelers | `old-butterfly` | 2 |
| Bee | Two balls and a wing | `old-bees` | 2 |
| Eagle | Wings are flat leaves with no feathers, and the tail is an oval | `old-animal-eagle` | 2 |
| Shell | A smooth oval, like a pebble | `old-piece-saltwhistle-shell` | 3 |
| Driftwood | A clean, straight pole | `old-piece-saltwhistle-driftwood` | 3 |
| Starfish | Five smooth ovals | `old-piece-saltwhistle-starfish` | 3 |
| Beehives | Four flat rings, like a cake. No way in for the bees | `old-beehives` | 4 |
| Well | A ring of upright rocks with gaps between. No bucket, rope, handle or water | `old-well` | 4 |
| Washing | Five stiff cards that hang still in the wind | `old-washing` | 4 |
| Woodpile | Logs with blank ends and no bark | `old-woodpile` | 4 |
| Beavers' lodge | A smooth brown ball under the sticks | `old-piece-coppermill-lodge` | 4 |
| Harbour wall and quay | Plain blocks with no stones, steps or weed; the rocks look stuck to the wall | `old-piece-marigold-mole` | 4 |
| Paddle steamer | The round box over each paddle is there, but no wheel turns inside it, and the flag is stiff | `old-boat-steamer` | 5 |
| Sailing boats | Sails and flags do not stir | `old-boat-sail` | 5 |
| Drawbridge | It never opens | `old-piece-windmere-drawbridge` | 5 |
| Platform and jetty by night | They turn almost black, though a lamp is lit just above | `old-platform`, `old-jetty` | 6 |

**One correction.** We first said the steamer's paddle wheels do not turn. What looks
like a wheel is painted on the box that covers it, and a box like that should stay
still. What is missing is the wheel itself, seen turning through an opening.

**Already planned elsewhere, so not repeated here:** rust, joints and ragged edges of the line in
[TRACK.md](TRACK.md); each animal's markings, and noticing *you*, in Photographer 4
([PHOTOGRAPHER.md](PHOTOGRAPHER.md)); yards and doorsteps in Photographer 6; empty carriages in
[CARRIAGES.md](CARRIAGES.md).

## The stories

- [ ] **1. Animals that really walk.** *I want to photograph a fox in mid step.*
  - Legs move from the hip or shoulder, in the order the real animal moves them. The body rises, dips and leans with the steps.
  - Rabbits and squirrels fold their back legs, push off and land on the front ones.
  - Grazing animals take a few slow steps now and then, and step round when they turn.
  - Standing still is alive too: breathing, an ear or tail flick, weight moved from one leg to another.
  - Starting, stopping and turning are smooth. A quicker animal takes quicker or longer steps.
  - The way of walking is kept apart from the shape, in `src/abilities/legs.ts` and `roam.ts`, so that every animal can use it at every level of detail.
  - *Checks:* a foot on the ground does not slide more than 2 cm in the size of the world; no foot sinks into a slope or hangs over it; nobody leaves their meadow, or walks into water, a wall or the line. In the catalogue, `Walk` and standing look different for every animal that has both.
- [ ] **2. Wings.** *I want a butterfly to fill the frame.*
  - Butterflies are drawn after real kinds that live in Alpine meadows, at least four, told apart by shape and markings. Feelers, a furry body, a paler underside to the wings. They settle on a flower and slowly open and close.
  - Bees have stripes, legs and two pairs of wings, and visit flowers one by one.
  - The eagle has separate feathers at its wing tips, rows of feathers above, a fan for a tail that steers, and it holds its wings curved.
  - Songbirds fold their wings when they land.
  - *Checks:* a new `Rest on a flower` button; a butterfly on a flower stays on it as the wind moves it; wings never pass through the body.
- [ ] **3. What the tide leaves.** *I want to kneel on the beach and find something.*
  - At least three kinds of shell with ribs or a spiral, some broken, some upside down.
  - Starfish with tapering arms, a bumpy skin and one arm curled. None perfectly even.
  - Driftwood that is bent, forked, split and silver grey, with a knot or two.
  - A little seaweed at the high water line. Things sit *in* the sand, not on it.
  - *Checks:* no two beside each other are the same; none under water at high tide or in the way of a door.
- [ ] **4. Round the houses and the water.** *I want every yard to be worth a picture.*
  - **Beehives:** round, of coiled straw, with a small doorway and bees going in and out.
  - **Well:** laid stones that fit together, a tiled roof, a handle, rope and bucket, and dark water that shows the sky.
  - **Washing:** shirts, socks, sheets and towels with pegs, moving in the same wind as the grass.
  - **Woodpile:** rings and cracks in the ends, bark, split logs among the round ones, a chopping block.
  - **Beavers' lodge:** all sticks and mud, wider than high, with green shoots, standing in water.
  - **Harbour wall and quay:** courses of worn stone, steps, iron rings, a dark wet line with weed. Rocks lie in a heap at its foot.
  - *Checks:* washing leans the way the grass leans; many alike share their shapes, so towns are no slower.
- [ ] **5. Boats and bridges that work.** *I want to watch the steamer go by.*
  - The steamer has openings in its paddle boxes and a wheel with boards turning inside. Its speed follows the boat, stops when the boat stops, and throws a little white water.
  - Flags and sails fill, flap and swing across when a boat turns.
  - The drawbridge lifts for a tall boat and comes down again. Its weights go down as the road goes up. Nobody can walk on it while it moves, and nobody is ever trapped.
  - *Checks:* each is a button in the catalogue: `Open`, `Let a boat through`; the paddles turn as far as the boat has gone; every door near it can still be reached on foot.
- [ ] **6. Lit by its own lamp.** *I want night pictures of the platform and the jetty.*
  - Boards, posts and the platform's edge catch a soft warm light from the lamp above, fading into blue.
  - At night, an unlit thing is deep blue with its shape still clear, never black.
  - Lamps stay soft. Windows and trains by night look as they do now.
  - *Checks:* measured in the catalogue at night: the ground under a lamp is brighter than the ground 3 units away, and an unlit platform is never darker than an agreed least. Day pictures do not change. Look at the new platform and lantern first, as they may already be right.
- [ ] **7. A better catalogue.** *I want to judge things quickly.*
  - A photograph of the real thing beside ours, where we have one with a licence that allows it, with its credit.
  - A small figure for size: a door, or a boot, never a person.
  - Its own check takes under two minutes. It takes about four now, as there are more than 240 entries.
  - *Checks:* no picture is loaded until it is asked for; the game itself does not grow.

## Before drawing anything

Look at photographs first and write down the details that make a thing itself. We have pictures of the
fox, deer, rabbit, squirrel, hedgehog, marmot, swan, eagle, ibex and robin. We still need, with licences
that allow sharing:

- cow, sheep, goat and hen, and how each of them, the fox and the rabbit moves its legs
- four Alpine butterflies and a honey bee, from above and from the side
- shells, starfish and driftwood
- straw beehives, a stone well, stacked firewood, a beaver lodge, an old harbour wall
- a paddle steamer with its paddles showing, and a Dutch drawbridge half open

Sizes, wing spans and steps are looked up and recorded in `test/standards.ts` with their source.

## Order

1. **Story 1**, then **2**: moving animals are what you will photograph most. The fox first.
2. **Story 4** for what Firnmere has room for: well, washing, woodpile, beehives.
3. **Story 6**, then **5** with the first boats.
4. **Story 3** and the rest of 4 and 5 with the places they belong to ([ISLAND.md](ISLAND.md)).
5. **Story 7** in small pieces along the way. The slow check first, as it is run for each of the others.

Each story is one pull request. A large one, like 1 or 4, may be split by animal or by thing.

## Done when

- Every row above has been drawn again and looked at in the catalogue, from close by, at every level of detail, by day and night, beside its photographs, then let in through the gate and seen in the game. Its old drawing is deleted.
- The owner has seen it and says it is right.
- Everything that moves does so in the same wind and the same light as the rest.
- The game is no slower from the train. We cannot measure real speed here, so the count of shapes drawn is compared before and after, and the owner tries it on a real computer.

## Remarks from the owner

None yet. Each one is added here with the address of what it is about, then given a story.
