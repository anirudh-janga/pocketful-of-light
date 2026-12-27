# The photographer

*The current direction. All plans: [README.md](README.md). Places: [ISLAND.md](ISLAND.md). Trains: [TRAINS.md](TRAINS.md).*

This is an open world game. You are a photographer on holiday on the island, seeing it through your own
eyes. Ride any train, sit in it or walk about in it, get down at any station,
wander through the meadows and along the lanes to anybody's door, take a boat
out, and photograph whatever you find. When you have seen enough, wait for the
next train.

**What stays.** Every way of following a train is still there: alongside,
ahead, from the window, inside, by the line and from above. Being on foot is one
more way to see the same world, never instead of them.

**What stays true.** The hand-drawn look, no people, no timers, no scores, no
way to fail. You never see your own feet, but the world knows you are there.

## A day out

1. Pick a train on the map, or follow the one you are on. Watch from outside or go in.
2. Walk along the carriage, sit by a window, take a picture of the lake.
3. Get down at the station. Follow a lane, or cut across the meadow.
4. Photograph a fox, a doorstep, a boat. The journal quietly fills in.
5. Row out on the water for the view back to the shore.
6. Climb aboard the next train, or open the map and go to another town.

## Measured against the real world

One unit is about 3 metres.

| Thing | In the game | Real |
|---|---|---|
| Eye height | 0.62 units, 1.86 m | About the eyes of a tall adult. Not yet checked against a source |
| Strolling | 1.5 units a second, 4.5 m/s | About 1.4 m/s ([walking pace](https://en.wikipedia.org/wiki/Preferred_walking_speed)). Three times quicker, so a meadow is not a chore |
| Hurrying (Shift) | 3.4 units a second | For crossing a whole place |
| Walking in a carriage | 0.55 units a second, 1.65 m/s | Close to real, because the rooms are small |
| Rowing | Up to 2.3 units a second | Quicker than life, like the walking |
| Steepest ground you can climb | About 45 degrees | Steeper turns you gently aside |
| Trains wait at a station | 14 seconds | Long enough to reach the door |

## Controls

As they are now. What they will become is in [DESKTOP.md](DESKTOP.md).

| Doing | Touch | Mouse and keyboard |
|---|---|---|
| Walk, row, move about indoors | Thumb stick, bottom left | Arrow keys or WASD; Shift hurries on foot |
| Look round | Drag | Drag with the mouse |
| Come closer | Pinch | Wheel |
| Get down, climb aboard, take a boat, step ashore | The red buttons, which appear when you can | The same buttons |
| Take a picture | The round red button | Space |

## The stories

### Built

- [x] **1. On foot.** *I want to get down from the train and walk.*
  - Every train calls at the station and waits there. One button offers to get down, or takes you to the next stop.
  - A thumb stick or the arrow keys walk; dragging looks round. You can walk from the platform to every door and every viewpoint, in every place, and `npm test` proves it.
  - Grass and wild flowers lean out of your way and slowly stand up again behind you.
  - You never fall in deep water, walk through a wall or tree, or get hurt by a train.
  - Standing beside a waiting train, one button climbs aboard. On the platform it says which train is next, and can skip the wait.
  - Going to another place on foot sets you down on its platform.
  - *How:* `walk.js` decides where you can stand, `feet.js` handles the stick and buttons, `gangway.js` and `piers.js` give plank walks where a platform has no ground beside it, `wind.js` parts the grass. *Checks:* P1 (two), `test/reach.mjs`.
- [x] **2. Walk about inside every train.** *I want to look closely at the rooms.*
  - Walk up and down each of the five rooms, round the tables and seats, and lean in to small things.
  - Go to any window and look out, with the country passing by. Step on to a seat, bench or bunk to sit down.
  - Each room remembers where you were.
  - *How:* `floorplan.js` works out the free floor from the furniture itself, so a new room needs no extra plan. *Check:* P2.
- [x] **3. Take a boat.** *I want to see the island from the water.*
  - A rowing boat waits on every stretch of open water big enough to row on. Row it anywhere with the thumb stick and step ashore wherever there is dry ground.
  - Steamers, sailing boats and fishing boats take you along on their rounds and bring you back to where you got on.
  - Boats have views from outside too: alongside and from above.
  - In Snowbell the lake is frozen, so you walk on it.
  - *How:* `moorings.js` knows where a boat floats, `rowing.js` draws them, `voyage.js` is time on the water. *Checks:* P3; for every place, each boat is reached on foot and rowed without touching land.

### To build

- [ ] **4. Wildlife, close up.** *I want to photograph animals well.*
  - **Looks.** Each animal is set beside photographs of the real one and gets the details in the table below. It must hold up when it fills the frame.
  - **Steps and wings** come first, in [DETAILS.md](DETAILS.md) stories 1 and 2.
  - **Small and cute.** They stay rounded storybook animals. Correct markings, gentle shapes.
  - **They notice you.** Today they only notice trains. Stroll and they look up and stay; hurry and they hop, trot or fly off, then come back when you are still. Farm animals and cats are never frightened, and may come nearer.
  - **They are caught doing things.** Every kind has at least three: grazing, washing, drinking, sleeping, playing, looking straight at you.
  - **The picture knows.** The album says what the animal was doing, and the journal has a page of them. At least one new moment for a rare one.
  - **Nothing jumps.** Changing from one thing to another is smooth, and nobody walks through water, walls or each other.
  - *Checks:* each kind really does all its things within a few minutes; a stroll past leaves it there and a run does not; it comes back; the existing rule that nobody stands in the wrong place still holds. Close portraits of every kind looked at.
  - *Care:* `fauna.js` already does too much. Split it first, for example one file for each group of animals' habits, one for noticing, one that puts them in the scene. Compare `fingerprint.mjs` before and after.

  | Animal | Details to get right |
  |---|---|
  | Fox | Black stockings, white bib and tail tip, dark backs to the ears, narrow muzzle, whiskers |
  | Deer and fawn | Pale rump, black nose, big ears, slim legs with dark hooves, spots only on the fawn |
  | Rabbit | Long ears lined pink, white underside to the tail, big hind feet, twitching nose |
  | Squirrel | Ear tufts, tail arched over the back, small hands holding a nut |
  | Hedgehog | Separate spines with pale tips, soft furry face, long wet nose, claws |
  | Marmot | Upright on watch, dark face, orange front teeth, black-tipped tail |
  | Swan and cygnets | Orange bill with a black knob and mask, folded wing feathers, grey young |
  | Ducks | A drake with a green head and white ring, a streaked brown mother, a blue wing patch |
  | Songbirds | Three real kinds told apart by markings, thin legs and claws, folded wing bars |
  | Eagle | Spread wing-tip feathers, golden nape, hooked bill |
  | Cow, sheep, goat | Hooves, nostrils, ear tags or bells, udder; curled horns and beard on the goat |
  | Cat, hen and chicks | Whiskers and striped coat; comb, wattles, scaly legs and layered feathers |
  | Butterflies | Patterned wings of real kinds, resting on flowers with wings shut |
  | One place only | Dolphin, stork, beaver, donkey, seal, puffin, reindeer and the snow bear with her cubs, to the same standard |

  Pictures to draw from are in [references](../references/README.md#wildlife) for the fox, deer, rabbit, squirrel, hedgehog, marmot, swan, robin, ibex and eagle. Find the rest the same way. iNaturalist's public API gives research-grade photographs marked CC0. Wikimedia Commons asked us to slow down, so go gently and stop when it refuses. Mind the kind: one swan there is a mute swan, ours, and the others are whoopers with yellow bills.
- [ ] **5. The camera.** *I want a simple camera of my own.*
  - One button lifts the camera and the edges of its viewfinder come into view. Lower it the same way.
  - It focuses by itself on what is in the middle, with a small frame that settles on it. Tap to choose something else.
  - A quiet line of text says what it is looking at: "Fox, washing".
  - Pinch to zoom. The button takes the picture. The picture is what was in the frame.
  - It works from everywhere: on foot, in a train, on a boat, and from the views outside.
  - The finer controls that exist now (height, tilt, soft background, frame shapes, *Hold the moment*) stay, tucked behind one button.
  - No battery, film to run out, score or grade.
  - *Checks:* the name shown matches what the album records; the subject is in focus in the saved picture; every button is at least 44 px and clear of the thumb stick on a phone.
- [ ] **6. Homes and lanes, close up.** *I want to reach a home and find it lived in.*
  - Every kind of home has a doorstep worth a picture: boots, a watering can, a sleeping cat, bread cooling, firewood, washing on a line.
  - These belong to their place: nets in Port Marigold, clogs in Windmere, snow shovels in Snowbell.
  - Benches to sit on, facing something. Signposts at crossings that name real places and point the right way.
  - Through a lit window you can make out a room.
  - Nothing looks unfinished from an arm's length away: door handles, window bars, roof edges, the backs of houses.
  - *Checks:* no doorstep blocks its door; every signpost points where it says; every bench can be reached. Each design photographed from arm's length on all four sides.
- [ ] **7. The whole island.** *I want to explore every part.*
  - Lanternfall and Highcrown (stories 7 and 9 of [ISLAND.md](ISLAND.md)), walked and rowed as well as ridden.
  - The Grand Tour and opening day (stories 12 and 13 there), played on foot, by train and by boat.

## Perhaps later

Not promised, and not to be started without asking: lenses and film, a
bicycle, weather that changes by itself, an exhibition of your own pictures in a
station waiting room.
